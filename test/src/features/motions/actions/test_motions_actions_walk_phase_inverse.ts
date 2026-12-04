import { TestValidator } from "@nestia/e2e";

import type {
  IWalkTempoClock,
} from "../../../../../packages/motions/src/internal/walk-tempo/IWalkTempoClock";
import type {
  IWalkTempoStrike,
} from "../../../../../packages/motions/src/internal/walk-tempo/IWalkTempoStrike";
import {
  walkTempoEntrainment,
} from "../../../../../packages/motions/src/internal/walk-tempo/walkTempoEntrainment";
import { nclose } from "../../internal/nclose";

/**
 * The phase inverse preserves the integrated clock on a heel-strike interval.
 *
 * Scenarios:
 *
 * 1. Shortened, unchanged and stretched steps pass both endpoints exactly,
 *    retain unit rate outside the interval and match the integral within it.
 * 2. A step just short of twice its planned length still inverts around its
 *    nearly stationary midpoint, in shuffled order.
 * 3. A zero-length or twice-length step is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The forward clock integrates the sinusoidal rate, and its inverse retains exact strike times.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the clock owner on one heel-strike interval for each admitted duration and both inadmissible limits.
 * @evidence contracts/development/testing.md#independent-expectations Uses the analytic integral at chosen film phases and bounds inverse error in seconds, including near the minimum derivative.
 */
export function test_motions_actions_walk_phase_inverse(): void {
  const strikes: readonly IWalkTempoStrike[] = [
    { time: 1, side: "left" },
    { time: 2, side: "right" },
  ];
  for (const duration of [0.125, 1, 1.25, 1.999]) {
    const end: number = 1 + duration;
    const clock: IWalkTempoClock = walkTempoEntrainment(strikes, [1, end])!;
    TestValidator.predicate(
      `the ${duration} s step's endpoints and exterior`,
      clock.toFilm(1) === 1 &&
        clock.toPlan(1) === 1 &&
        clock.toFilm(2) === end &&
        clock.toPlan(end) === 2 &&
        clock.toFilm(0.5) === 0.5 &&
        clock.toPlan(0.5) === 0.5 &&
        nclose(clock.toFilm(2.25), end + 0.25, 1e-14) &&
        nclose(clock.toPlan(end + 0.25), 2.25, 1e-14),
    );
    const amplitude: number = 2 * (1 / duration - 1);
    for (const u of [0.73, 0.499, 0.06, 0.5, 0.98, 0.501, 0.73]) {
      const film: number = 1 + u * duration;
      const plan: number =
        1 + duration * (u + (amplitude / 2) * (u - Math.sin(2 * Math.PI * u) / (2 * Math.PI)));
      TestValidator.predicate(
        `${duration} s step at phase ${u}`,
        nclose(clock.toPlan(film), plan, 1e-14) &&
          nclose(clock.toFilm(plan), film, 1e-9),
      );
    }
  }
  // At this stretch, the centered integral starts with pi² u³ / 3.
  // The linear term and the remainder affect less than a nanosecond.
  const duration: number = 2 - 2 ** -50;
  const nearLimit: IWalkTempoClock = walkTempoEntrainment(strikes, [
    1,
    1 + duration,
  ])!;
  const elapsed: number = 2 ** -45;
  const centered: number = Math.cbrt((3 * elapsed) / (duration * Math.PI ** 2));
  TestValidator.predicate(
    "the almost stationary midpoint retains representable plan offsets",
    nclose(
      nearLimit.toFilm(1.5 + elapsed),
      1 + duration * (0.5 + centered),
      1e-9,
    ),
  );
  for (const end of [1, 3])
    TestValidator.error(`inadmissible strike at ${end} s`, (): void => {
      walkTempoEntrainment(strikes, [1, end]);
    });
}
