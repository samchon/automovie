import { TestValidator } from "@nestia/e2e";

import { clampProductionSeconds } from "../../src/clampProductionSeconds";

/**
 * Pin the closed time interval used by actual Viewer seek and redraw
 * completion.
 *
 * Scenarios:
 *
 * 1. Interior values and both endpoints remain exact; outside times hit a bound.
 * 2. An unbounded time clamps to a bound; a nonpositive duration fails admission.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The comment lists the two scenarios, preserved and bounded times and refused inputs, and the clamp behavior each pins.
 * @evidence contracts/development/testing.md#behavioral-verification The generated runner discovers this export and calls the clamp used by subjectOfFilm with literal numbers. It checks preserved times, both clamped bounds and refusal of invalid inputs.
 * @evidence contracts/development/testing.md#independent-expectations Expected values come from the closed interval from zero to a literal fifteen-second duration; 2.125 is exactly representable, so equality needs no tolerance. Cases cover times just outside each end, both ends, one interior time, both unbounded times, and zero, negative and negative-infinite durations. Browser controls and drawing belong to Viewer review.
 */
export function test_clamp_production_seconds(): void {
  for (const [seconds, expected] of [
    [-0.125, 0],
    [0, 0],
    [2.125, 2.125],
    [15, 15],
    [15.125, 15],
  ] as const)
    TestValidator.predicate(
      `clamped ${seconds} seconds`,
      clampProductionSeconds(seconds, 15) === expected,
    );

  for (const [seconds, expected] of [
    [Infinity, 15],
    [-Infinity, 0],
  ] as const)
    TestValidator.predicate(
      `unbounded time ${seconds} clamps`,
      clampProductionSeconds(seconds, 15) === expected,
    );
  for (const duration of [0, -1, -Infinity])
    TestValidator.error(`nonpositive duration ${duration}`, (): number =>
      clampProductionSeconds(1, duration),
    );
}
