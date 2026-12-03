import { prepareMotionIntervalLinear } from "../../../../../packages/motions/src/compose/internal/prepareMotionIntervalLinear";
import { prepareMotionIntervalProgress } from "../../../../../packages/motions/src/compose/internal/prepareMotionIntervalProgress";
import type { IMotionIntervalPrepared } from "../../../../../packages/motions/src/compose/internal/IMotionIntervalPrepared";
import { prepareMotionClock } from "../../../../../packages/motions/src/compose/internal/prepareMotionClock";
import { motionClock } from "../../../../../packages/motions/src/compose/internal/motionClock";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/** Rounding of one quotient and one quintic, unitless. */
const ROUNDING: number = 1e-12;

/**
 * `AutoMovieMotionInterval` reads progress over a window: `linear` is the
 * clamped uniform share, `progress` its minimum-jerk share `10u³ − 15u⁴ + 6u⁵`
 * (Flash and Hogan 1985), and `motionClock.prepare` reads the same over a
 * clock's named window.
 *
 * Scenarios:
 *
 * 1. Over 1 to 3 s: 0 before, ¼ at 1.5 s, 1 after; the minimum-jerk share of ¼ is
 *    0.103515625.
 * 2. A window of no length steps at its close.
 * 3. A named window of a clock (`reach` at 0.5 s to `hold` at 2.5 s) reads the
 *    same as its seconds.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names clamping before and after, quarter-window minimum jerk, a zero-length step and a prepared named interval.
 * @evidence contracts/development/testing.md#behavioral-verification Calls AutoMovieMotionInterval linear and progress with authored seconds and queries motionClock.prepare's named-window reader on one clock.
 * @evidence contracts/development/testing.md#independent-expectations Both interior inputs are one quarter of their windows. The quintic at one quarter gives 0.103515625. Equal endpoints switch to share 1 exactly at the shared second.
 */
export function test_motions_compose_motion_interval(): void {
  const linear = prepareMotionIntervalLinear(1, 3);
  const point = prepareMotionIntervalLinear(2, 2);
  const progress = prepareMotionIntervalProgress(1, 3);
  // 1. Uniform and minimum-jerk shares.
  TestValidator.predicate(
    "clamped uniform and minimum-jerk progress",
    linear(0) === 0 &&
      nclose(linear(1.5), 0.25, ROUNDING) &&
      linear(4) === 1 &&
      nclose(
        progress(1.5),
        0.103515625,
        ROUNDING,
      ),
  );

  // 2. A window of no length.
  TestValidator.predicate(
    "an empty window steps at its close",
    point(1.999) === 0 &&
      point(2) === 1,
  );

  // 3. A named window.
  const named: IMotionIntervalPrepared = prepareMotionClock(
    motionClock(3, [
      { name: "reach", time: 0.5 },
      { name: "hold", time: 2.5 },
    ]),
    "reach",
    "hold",
  );
  TestValidator.predicate(
    "a named window reads its seconds",
    nclose(named.linear(1), 0.25, ROUNDING) &&
      nclose(named.progress(1), 0.103515625, ROUNDING),
  );
}
