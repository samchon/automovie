import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  driveViewerTransport,
  type IDrivenViewerTransport,
} from "../test/playback/driveViewerTransport";
import { playViewerTransport } from "./playViewerTransport";
import { seekViewerTransport } from "./seekViewerTransport";
import { setViewerTransport } from "./setViewerTransport";
import { tickViewerTransport } from "./tickViewerTransport";

describe("tickViewerTransport", (): void => {
  test("moves the film by the rate times the wall time at every positive rate", async (): Promise<void> => {
    for (const rate of [0.05, 0.3, 1, 3, 16]) {
      const driven: IDrivenViewerTransport = driveViewerTransport({
        available: { start: 0, end: 100 },
        settings: { grid: null, rate },
      });
      await playViewerTransport(driven.state);
      // Uneven ticks reach the same second as one step.
      for (const wall of [0.1, 0.7, 0.016, 1.184]) {
        driven.elapse(wall);
        tickViewerTransport(driven.state);
      }
      assert.ok(Math.abs(driven.state.snapshot.seconds - 2 * rate) <= 1e-9);
    }
  });

  test("holds the frame between grid boundaries and places nothing twice", async (): Promise<void> => {
    const driven: IDrivenViewerTransport = driveViewerTransport();
    await playViewerTransport(driven.state);
    driven.elapse(0.05);
    assert.equal(tickViewerTransport(driven.state), false);
    driven.elapse(0.06);
    assert.equal(tickViewerTransport(driven.state), true);
    driven.elapse(0.04);
    assert.equal(tickViewerTransport(driven.state), false);
    assert.deepEqual(driven.placed, [{ second: 0.1, side: undefined }]);
  });

  test("places the frames of a grid whose origin is not zero", async (): Promise<void> => {
    const driven: IDrivenViewerTransport = driveViewerTransport({
      settings: { grid: { rate: { numerator: 30, denominator: 1 }, origin: 0.5 } },
    });
    seekViewerTransport(driven.state, 0.5);
    await playViewerTransport(driven.state);
    driven.elapse(0.05);
    tickViewerTransport(driven.state);
    assert.ok(Math.abs(driven.state.snapshot.seconds - (0.5 + 1 / 30)) <= 1e-12);
  });

  test("keeps fractional frame rates exact far into a film", async (): Promise<void> => {
    const driven: IDrivenViewerTransport = driveViewerTransport({
      available: { start: 0, end: 4000 },
      frameRate: { numerator: 24000, denominator: 1001 },
    });
    seekViewerTransport(driven.state, 3603);
    await playViewerTransport(driven.state);
    driven.elapse(0.62);
    tickViewerTransport(driven.state);
    // Frame 86400 of 24000/1001 frames per second.
    assert.equal(driven.state.snapshot.seconds, 3603.6);
  });

  test("never places a second before the one playback started from", async (): Promise<void> => {
    const driven: IDrivenViewerTransport = driveViewerTransport();
    seekViewerTransport(driven.state, 0.25);
    await playViewerTransport(driven.state);
    driven.elapse(0.03);
    assert.equal(tickViewerTransport(driven.state), false);
    assert.equal(driven.state.snapshot.seconds, 0.25);
  });

  test("places the left limit of the exact end once and stops", async (): Promise<void> => {
    const driven: IDrivenViewerTransport = driveViewerTransport({
      settings: { interval: [0, 2.25] },
    });
    await playViewerTransport(driven.state);
    driven.elapse(20);
    assert.equal(tickViewerTransport(driven.state), true);
    assert.deepEqual(driven.placed, [{ second: 2.25, side: "left" }]);
    assert.equal(driven.state.snapshot.playing, false);
    assert.equal(driven.state.snapshot.side, "left");
    driven.elapse(1);
    assert.equal(tickViewerTransport(driven.state), false);
  });

  test("places the opposite side when playback stops at the same second as the requested cut", async (): Promise<void> => {
    const driven: IDrivenViewerTransport = driveViewerTransport({
      settings: { interval: [0, 2.25], mode: "once" },
    });
    seekViewerTransport(driven.state, 2.2);
    await playViewerTransport(driven.state);
    setViewerTransport(driven.state, { interval: [0, 2.2] });
    driven.elapse(0.01);
    assert.equal(tickViewerTransport(driven.state), true);
    assert.equal(driven.state.snapshot.playing, false);
    assert.equal(driven.state.snapshot.side, "left");
    assert.deepEqual(driven.placed.at(-1), { second: 2.2, side: "left" });
  });

  test("repeats an interval in phase, also after a tick longer than a cycle", async (): Promise<void> => {
    for (const ticks of [[5], [0.7, 1.1, 0.9, 2.3]]) {
      const driven: IDrivenViewerTransport = driveViewerTransport({
        settings: { interval: [1, 3], mode: "loop", grid: null },
      });
      await playViewerTransport(driven.state);
      for (const wall of ticks) {
        driven.elapse(wall);
        tickViewerTransport(driven.state);
      }
      assert.ok(Math.abs(driven.state.snapshot.seconds - 2) <= 1e-9);
      assert.equal(driven.state.snapshot.playing, true);
      // Every wrap a reader could see is a discontinuity.
      assert.equal(driven.state.snapshot.jump, ticks.length === 1 ? 1 : 2);
    }
  });

  test("keeps the last displayed second, stops and rethrows a refusal", async (): Promise<void> => {
    const driven: IDrivenViewerTransport = driveViewerTransport({
      place: (second: number): void => {
        if (second > 1) throw new Error("unplaceable");
      },
    });
    await playViewerTransport(driven.state);
    driven.elapse(1);
    tickViewerTransport(driven.state);
    driven.elapse(1);
    assert.throws(
      (): boolean => tickViewerTransport(driven.state),
      /unplaceable/u,
    );
    const { seconds, wanted, playing, error } = driven.state.snapshot;
    assert.deepEqual([seconds, wanted, playing, error], [1, 1, false, "unplaceable"]);
  });

  test("rewinds and names the refused second before a sound that cannot be silenced", async (): Promise<void> => {
    const [refusal, noise]: Error[] = ["unplaceable", "no silence"].map((text) => new Error(text));
    let silenced: boolean = true;
    const driven: IDrivenViewerTransport = driveViewerTransport({
      place: (second: number): void => {
        if (second > 1) throw refusal;
      },
      audio: {
        play: async (): Promise<void> => {},
        pause: (): void => { if (!silenced) throw noise; },
      },
    });
    await playViewerTransport(driven.state);
    driven.elapse(1);
    tickViewerTransport(driven.state);
    silenced = false;
    driven.elapse(1);
    assert.throws((): boolean => tickViewerTransport(driven.state), (error: unknown): boolean => {
      assert.ok(error instanceof AggregateError);
      assert.deepEqual(error.errors, [refusal, noise]);
      return true;
    });
    const { seconds, wanted, playing, error } = driven.state.snapshot;
    assert.deepEqual([seconds, wanted, playing, error], [1, 1, false, "unplaceable\nno silence"]);
  });

  test("stops on a step the film clock refuses", async (): Promise<void> => {
    const driven: IDrivenViewerTransport = driveViewerTransport();
    setViewerTransport(driven.state, { rate: Number.MAX_VALUE });
    await playViewerTransport(driven.state);
    driven.elapse(10);
    assert.throws((): boolean => tickViewerTransport(driven.state), /overflowed/u);
    assert.equal(driven.state.snapshot.playing, false);
    assert.equal(driven.state.snapshot.seconds, 0);
  });
});
