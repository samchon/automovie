import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  driveViewerTransport,
  type IDrivenViewerTransport,
} from "../test/playback/driveViewerTransport";
import { playViewerTransport } from "./playViewerTransport";
import { seekViewerTransport } from "./seekViewerTransport";
import { setViewerTransport } from "./setViewerTransport";
import { setViewerTransportInterval } from "./setViewerTransportInterval";
import { tickViewerTransport } from "./tickViewerTransport";

describe("setViewerTransport", (): void => {
  test("admits a single snapshot of a changing grid rate", (): void => {
    const driven: IDrivenViewerTransport = driveViewerTransport();
    let reads: number = 0;
    setViewerTransport(driven.state, {
      grid: {
        origin: 0,
        get rate() {
          return ++reads === 1
            ? { numerator: 24, denominator: 1 }
            : { numerator: 30000, denominator: 1001 };
        },
      },
    });
    assert.deepEqual(driven.state.clock.transport.grid, {
      origin: 0,
      rate: { numerator: 24, denominator: 1 },
    });
    assert.equal(reads, 1);
    assert.deepEqual(driven.placed, []);
  });

  test("continues at a new rate from the second it had reached", async (): Promise<void> => {
    const driven: IDrivenViewerTransport = driveViewerTransport({
      settings: { grid: null },
    });
    await playViewerTransport(driven.state);
    driven.elapse(3.2);
    setViewerTransport(driven.state, { rate: 0.05 });
    assert.ok(Math.abs(driven.state.snapshot.seconds - 3.2) < 1e-9);
    assert.equal(driven.state.snapshot.playing, true);
    driven.elapse(10);
    tickViewerTransport(driven.state);
    assert.ok(Math.abs(driven.state.snapshot.seconds - 3.7) < 1e-9);
    assert.equal(driven.state.snapshot.jump, 0);
  });

  test("keeps the held frame when the rate changes between two frames", async (): Promise<void> => {
    const driven: IDrivenViewerTransport = driveViewerTransport();
    await playViewerTransport(driven.state);
    driven.elapse(0.15);
    setViewerTransport(driven.state, { rate: 2 });
    driven.elapse(0.01);
    tickViewerTransport(driven.state);
    assert.deepEqual(driven.placed, [{ second: 0.1, side: undefined }]);
  });

  test("does not revive stopped playback when the rate changes after reaching a non-loop endpoint", async (): Promise<void> => {
    const driven: IDrivenViewerTransport = driveViewerTransport({
      settings: { interval: [0, 2.25], mode: "once" },
    });
    await playViewerTransport(driven.state);
    driven.elapse(5);
    setViewerTransport(driven.state, { rate: 2 });
    assert.equal(driven.state.snapshot.playing, false);
    assert.equal(driven.state.snapshot.seconds, 2.25);
    assert.equal(driven.state.snapshot.side, "left");
    assert.deepEqual(driven.placed, [{ second: 2.25, side: "left" }]);
    driven.elapse(1);
    assert.equal(tickViewerTransport(driven.state), false);
  });

  test("keeps the clock as it was when the film clock refuses a change", (): void => {
    const driven: IDrivenViewerTransport = driveViewerTransport();
    const { snapshot } = driven.state;
    for (const [change, reason] of [
      [{ rate: 0 }, /playback rate must be positive/u],
      [{ rate: -1 }, /playback rate must be positive/u],
      [{ interval: [2, 2] }, /playback interval must have ordered bounds/u],
      [{ interval: [3, 1] }, /playback interval must have ordered bounds/u],
      [{ interval: [-0.5, 2] }, /Review interval must remain inside/u],
      [{ interval: [1, 4.5] }, /Review interval must remain inside/u],
      [{ grid: { rate: { numerator: 0, denominator: 1 }, origin: 0 } }, /playback grid must have a positive rate/u],
    ] as const)
      assert.throws((): void => setViewerTransport(driven.state, change), reason);
    assert.equal(driven.state.snapshot, snapshot);
  });

  test("snapshots change getters once so post-tick admission cannot be bypassed", async (): Promise<void> => {
    const driven: IDrivenViewerTransport = driveViewerTransport();
    await playViewerTransport(driven.state);
    driven.elapse(0.15);
    let rateReads: number = 0;
    setViewerTransport(driven.state, {
      get rate(): number {
        ++rateReads;
        return rateReads === 1 ? 2 : -1;
      },
    });
    assert.equal(rateReads, 1);
    assert.equal(driven.state.snapshot.rate, 2);
    driven.elapse(0.01);
    tickViewerTransport(driven.state);
    assert.deepEqual(driven.placed, [{ second: 0.1, side: undefined }]);

    let rejectedReads: number = 0;
    const beforeSnapshot = driven.state.snapshot;
    assert.throws((): void =>
      setViewerTransport(driven.state, {
        get rate(): number {
          ++rejectedReads;
          return rejectedReads === 1 ? -1 : 2;
        },
      }),
      /playback rate must be positive/u,
    );
    assert.equal(rejectedReads, 1);
    assert.equal(driven.state.snapshot, beforeSnapshot);
  });

  test("moves a second outside a new interval to its nearest end", (): void => {
    const driven: IDrivenViewerTransport = driveViewerTransport();
    seekViewerTransport(driven.state, 3);
    setViewerTransport(driven.state, { interval: [0.5, 2] });
    assert.equal(driven.state.snapshot.seconds, 2);
    setViewerTransport(driven.state, { interval: [1, 4] });
    assert.equal(driven.state.snapshot.seconds, 2);
    assert.equal(driven.state.snapshot.jump, 2);
  });

  test("leaves a stopped second outside the interval alone under any other change", (): void => {
    const driven: IDrivenViewerTransport = driveViewerTransport({
      settings: { interval: [1, 2] },
    });
    seekViewerTransport(driven.state, 3);
    setViewerTransport(driven.state, { rate: 2, mode: "loop" });
    assert.equal(driven.state.snapshot.seconds, 3);
  });

  test("selects a review interval stopped at its start, or changes nothing", async (): Promise<void> => {
    const driven: IDrivenViewerTransport = driveViewerTransport();
    await playViewerTransport(driven.state);
    for (const [start, end] of [
      [-0.5, 2],
      [1, 4.5],
      [2, 2],
      [3, 1],
    ] as const)
      assert.throws((): void =>
        setViewerTransportInterval(driven.state, start, end),
        start >= end ? /playback interval must have ordered bounds/u : /Review interval must remain inside/u,
      );
    assert.equal(driven.state.snapshot.playing, true);
    setViewerTransportInterval(driven.state, 1, 2);
    const { seconds, interval, playing } = driven.state.snapshot;
    assert.deepEqual([seconds, interval, playing], [1, [1, 2], false]);
  });
});
