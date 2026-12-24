import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  driveViewerTransport,
  type IDrivenViewerTransport,
} from "../test/playback/driveViewerTransport";
import { playViewerTransport } from "./playViewerTransport";
import { seekViewerTransport } from "./seekViewerTransport";

describe("seekViewerTransport", (): void => {
  test("stops and places the nearest second of the available range", async (): Promise<void> => {
    for (const [wanted, second] of [
      [1, 1],
      [2.51, 2.51],
      [4, 4],
      [99, 4],
      [-3, 1],
    ] as const) {
      const driven: IDrivenViewerTransport = driveViewerTransport({
        available: { start: 1, end: 4 },
      });
      await playViewerTransport(driven.state);
      seekViewerTransport(driven.state, wanted);
      assert.deepEqual(driven.placed, [{ second, side: undefined }]);
      assert.equal(driven.state.snapshot.seconds, second);
      assert.equal(driven.state.snapshot.playing, false);
      assert.equal(driven.state.snapshot.jump, second === 1 ? 0 : 1);
    }
  });

  test("keeps the displayed second and the cursor on a refusal", async (): Promise<void> => {
    const driven: IDrivenViewerTransport = driveViewerTransport({
      place: (second: number): void => {
        if (second === 3) throw new Error("unplaceable");
      },
    });
    seekViewerTransport(driven.state, 2);
    assert.throws((): void => seekViewerTransport(driven.state, 3), /unplaceable/u);
    assert.equal(driven.state.snapshot.seconds, 2);
    assert.equal(driven.state.snapshot.error, "unplaceable");
    await playViewerTransport(driven.state);
    assert.equal(driven.state.clock.transport.second, 2);
    assert.equal(driven.state.snapshot.error, null);
  });
});
