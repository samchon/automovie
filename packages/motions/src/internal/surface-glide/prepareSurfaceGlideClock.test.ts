import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { ISurfaceGlideTrajectory } from "./ISurfaceGlideTrajectory";
import { prepareSurfaceGlideClock } from "./prepareSurfaceGlideClock";

/**
 * Each distance has three bounded speed intervals below 8 m. Sixty-four
 * binary64 rounding units at 8 m enclose their integration and addition.
 */
const ROUNDING: number = 64 * Number.EPSILON * 8;

/** Whether two travels agree within the rounding above. */
function close(actual: number, expected: number): boolean {
  return Math.abs(actual - expected) <= ROUNDING;
}

/** The axis a refused glide names. */
function refusal(run: () => unknown): string | undefined {
  try {
    run();
  } catch (error: unknown) {
    if (error instanceof AutoMovieMotionHumanRefusal) return error.axis;
    throw error;
  }
  return undefined;
}

describe("prepareSurfaceGlideClock", () => {
  // A 4 s glide at 2 m/s entered at 1 m/s: the cubic acquisition takes 0.8 s
  // and the stop brakes over the last 1.4 s. The expectations integrate the
  // cubic speed change over each interval and count acquisition and braking
  // as deficits from full-speed travel.
  const stopped: ISurfaceGlideTrajectory = prepareSurfaceGlideClock({
    duration: 4,
    speed: 2,
    stop: true,
  }).prepare(1);
  const pass: ISurfaceGlideTrajectory = prepareSurfaceGlideClock({
    duration: 4,
    speed: 2,
  }).prepare(1);

  test("acquires the chosen speed over the exact area of its cubic ramp", () => {
    assert.ok(close(stopped.sample(0.4).distance, 0.475));
    assert.ok(close(stopped.sample(0.4).acquired, 0.5));
    assert.ok(close(stopped.sample(2).distance, 3.6));
    assert.ok(close(stopped.sample(-1).distance, 0));
  });

  test("brakes from its own origin and ends at the stopped travel", () => {
    assert.ok(close(stopped.sample(3.3).braked, 0.5));
    assert.ok(close(stopped.sample(3.3).distance, 5.9375));
    assert.ok(close(stopped.sample(5).distance, 6.2));
    assert.ok(close(stopped.travel, 6.2));
    assert.ok(close(pass.sample(4).distance, 7.6));
    assert.ok(close(pass.sample(4).braked, 0));
  });

  test("refuses a zero duration or speed before staging a glide", () => {
    assert.equal(refusal(() => prepareSurfaceGlideClock({ duration: 0, speed: 2 })), "duration");
    assert.equal(refusal(() => prepareSurfaceGlideClock({ duration: 2, speed: 0 })), "speed");
  });
});
