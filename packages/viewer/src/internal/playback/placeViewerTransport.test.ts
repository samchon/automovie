import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  driveViewerTransport,
  type IDrivenViewerTransport,
} from "../test/playback/driveViewerTransport";
import { disposeViewerTransport } from "./disposeViewerTransport";
import { playViewerTransport } from "./playViewerTransport";
import { seekViewerTransport } from "./seekViewerTransport";
import { subscribeViewerTransport } from "./subscribeViewerTransport";
import { tickViewerTransport } from "./tickViewerTransport";

describe("placeViewerTransport", (): void => {
  /** A driven transport whose producer settles only when told to. */
  interface ISlow extends IDrivenViewerTransport {
    pending: { settle(): void; refuse(error: Error): void }[];
    flush(): Promise<void>;
  }

  function slow(): ISlow {
    const pending: ISlow["pending"] = [];
    return {
      ...driveViewerTransport({
        place: (): Promise<void> =>
          new Promise<void>((resolve, reject): void => {
            pending.push({ settle: resolve, refuse: reject });
          }),
      }),
      pending,
      flush: (): Promise<void> => new Promise<void>((resolve): void => {
        setImmediate(resolve);
      }),
    };
  }

  test("keeps one placement pending and shows the newest second last", async (): Promise<void> => {
    const driven: ISlow = slow();
    await playViewerTransport(driven.state);
    for (let tick: number = 0; tick < 12; ++tick) {
      driven.elapse(0.11);
      assert.equal(tickViewerTransport(driven.state), false);
      assert.equal(driven.pending.length, 1);
    }
    assert.equal(driven.state.snapshot.seconds, 0);
    assert.equal(driven.state.snapshot.wanted, 1.3);
    driven.pending[0]!.settle();
    await driven.flush();
    assert.equal(driven.state.snapshot.seconds, 0.1);
    assert.equal(driven.pending.length, 2);
    driven.pending[1]!.settle();
    await driven.flush();
    assert.equal(driven.state.snapshot.seconds, 1.3);
    assert.equal(driven.pending.length, 2);
  });

  test("tells its readers when a placement settles, not when it starts", async (): Promise<void> => {
    const driven: ISlow = slow();
    const seen: number[] = [];
    subscribeViewerTransport(driven.state, (): void => {
      seen.push(driven.state.snapshot.seconds);
    });
    seekViewerTransport(driven.state, 3);
    driven.pending[0]!.settle();
    await driven.flush();
    assert.deepEqual(seen, [0, 3]);
  });

  test("stops on a rejected placement and keeps the last displayed second", async (): Promise<void> => {
    const driven: ISlow = slow();
    await playViewerTransport(driven.state);
    driven.elapse(1);
    tickViewerTransport(driven.state);
    driven.pending[0]!.refuse(new Error("lost"));
    await driven.flush();
    const { seconds, wanted, playing, error } = driven.state.snapshot;
    assert.deepEqual([seconds, wanted, playing, error], [0, 0, false, "lost"]);
    assert.equal(driven.state.clock.transport.second, 0);
    await playViewerTransport(driven.state);
    driven.elapse(0.2);
    tickViewerTransport(driven.state);
    assert.equal(driven.state.snapshot.wanted, 0.2);
  });

  test("fails on a newer placement that is refused at once, and does not wait for it", async (): Promise<void> => {
    let calls: number = 0;
    let settle: () => void = (): void => undefined;
    const driven: IDrivenViewerTransport = driveViewerTransport({
      place: (): Promise<void> => {
        if (++calls > 1) throw new Error("gone");
        return new Promise<void>((resolve): void => {
          settle = resolve;
        });
      },
    });
    seekViewerTransport(driven.state, 1);
    seekViewerTransport(driven.state, 2);
    settle();
    await new Promise<void>((resolve): void => {
      setTimeout(resolve, 0);
    });
    assert.equal(driven.state.pending, false);
    assert.equal(driven.state.snapshot.error, "gone");
    assert.equal(driven.state.snapshot.seconds, 1);
  });

  test("drops a placement that settles after disposal", async (): Promise<void> => {
    for (const end of ["settle", "refuse"] as const) {
      const driven: ISlow = slow();
      seekViewerTransport(driven.state, 3);
      const last = driven.state.snapshot;
      disposeViewerTransport(driven.state);
      driven.pending[0]![end](new Error("late"));
      await driven.flush();
      assert.equal(driven.state.snapshot, last);
      assert.throws((): void => seekViewerTransport(driven.state, 1), /disposed/u);
    }
  });
});
