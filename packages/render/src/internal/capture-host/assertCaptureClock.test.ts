import assert from "node:assert/strict";
import { test } from "vitest";
import { withFrameGrid } from "../encoded-timing/withFrameGrid";
import { assertCaptureClock } from "./assertCaptureClock";

/** Whether a page of this clock is admitted. */
function admits(fps: number, durationSeconds: number, frameCount: number): boolean {
  try {
    assertCaptureClock(
      { ready: true, durationSeconds, fps, frameCount },
      { durationSeconds, fps },
    );
    return true;
  } catch {
    return false;
  }
}

test("admits every length of a film at a whole or a rational rate", (): void => {
  for (const [numerator, denominator] of [
    [24_000, 1001],
    [30_000, 1001],
    [60_000, 1001],
    [24, 1],
    [30, 1],
  ] as const) {
    const fps: number = numerator / denominator;
    for (let count: number = 1; count <= 2000; ++count) {
      const duration: number = (count * denominator) / numerator;
      assert.ok(admits(fps, duration, count), `${count} at ${fps}`);
      assert.ok(!admits(fps, duration, count + 1), `${count} at ${fps}`);
    }
  }
});

test("counts a shortened last interval as a frame", (): void => {
  const half: number = withFrameGrid(24_000 / 1001, (grid) => grid.seconds(1)) / 2;
  assert.ok(admits(24_000 / 1001, 1001 / 1000 + half, 25));
  assert.ok(!admits(24_000 / 1001, 1001 / 1000 + half, 24));
});
