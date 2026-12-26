import type {
  IAutoMovieAssertCaptureClockExpected,
  IAutoMovieAssertCaptureClockHost,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";
import { assertCaptureClock } from "./assertCaptureClock";

const NTSC_FILM: number = 24_000 / 1001;
const NTSC_VIDEO: number = 30_000 / 1001;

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

test("counts a shortened last interval as a frame and refuses the count beside it", (): void => {
  const lengths: readonly (readonly [fps: number, seconds: number, count: number])[] = [
    // 24000/1001 a second: 1 s holds 23.976, 1.001 s holds 24 and half a frame more is a 25th.
    [NTSC_FILM, 1, 24],
    [NTSC_FILM, 1.001, 24],
    [NTSC_FILM, 1.001 + 1001 / 48_000, 25],
    [NTSC_FILM, 10, 240], // 239.76
    [NTSC_VIDEO, 60, 1799], // 1798.2, of which rounding to the nearest drops the last
    [24, 0.1, 3], // 2.4
  ];
  for (const [fps, seconds, count] of lengths)
    assert.deepEqual(
      [count - 1, count, count + 1].map((given: number): boolean => admits(fps, seconds, given)),
      [false, true, false],
      `${seconds} s at ${fps}`,
    );
});

test("refuses a page that is not ready or runs another film's clock", (): void => {
  const page: IAutoMovieAssertCaptureClockHost = {
    ready: true, durationSeconds: 2, fps: 24, frameCount: 48,
  };
  const film: IAutoMovieAssertCaptureClockExpected = { durationSeconds: 2, fps: 24 };
  assertCaptureClock(page, film);
  // Each clock below counts its own frames rightly, so only the commission refuses it.
  for (const host of [
    { ...page, ready: false },
    { ...page, durationSeconds: 1, frameCount: 24 },
    { ...page, fps: 25, frameCount: 50 },
  ])
    assert.throws(
      (): void => assertCaptureClock(host, film),
      /does not expose the complete commissioned clock/u,
    );
});
