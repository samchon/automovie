import { TestValidator } from "@nestia/e2e";

import type { IPrepareHumanAdaptiveKnotsKnots } from "../../../../../packages/motions/src/internal/posture-curves/IPrepareHumanAdaptiveKnotsKnots";
import type { PrepareHumanAdaptiveKnotsTolerance } from "../../../../../packages/motions/src/internal/posture-curves/PrepareHumanAdaptiveKnotsTolerance";
import { prepareHumanAdaptiveKnots } from "../../../../../packages/motions/src/internal/posture-curves/prepareHumanAdaptiveKnots";

/**
 * Knots bounded to a finest width of half a 60 fps frame stop refining a span
 * whose reading jumps, and keep every knot of a span that converges coarser.
 *
 * The displayed hand of a screw drive flickered where its arm flipped branch
 * for an instant. The unbounded trajectory halved around each flicker toward
 * binary64's resolution of the second, one arm solve per knot, so the take
 * never finished; bounded by knot count instead, it finished with the knots
 * crowded around the flicker, and the spline through them rang by tenths of a
 * metre.
 *
 * Scenarios:
 *
 * 1. A reading that flips 5 mm every microsecond over a 3.7 s span, which no
 *    spacing above a microsecond meets, ends with every knot spacing at least
 *    the finest width, one evaluation per knot.
 * 2. A smooth reading converges with the same knots, bounded or not.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The summary names the bound and both outcomes; the scenarios list the jumping and smooth readings.
 * @evidence contracts/development/testing.md#behavioral-verification Places knots through the motion package's own AutoKnots owner with and without the bound and counts the evaluations it makes.
 * @evidence contracts/development/testing.md#independent-expectations A split is made only while both halves are at least the bound, so no final spacing is narrower, whichever sub-intervals the flips happen to pass; the smooth reading's unbounded knots are the reference.
 *
 * The grip hand trajectory (`prepareHumanGripHand`) passes this bound; the
 * driving-a-screw scene check plays the take that exposed it.
 */
export function test_motions_posture_adaptive_knots_bound(): void {
  const from: number = 1.47;
  const to: number = 5.16;
  const finest: number = 1 / 120;
  const tolerance: PrepareHumanAdaptiveKnotsTolerance = {
    kind: "absolute",
    absolute: 0.001,
  };

  // 1. A reading that flips 5 mm every microsecond, as a solve flipping
  // between two arm branches does: no spacing above a microsecond meets the
  // millimetre, so only the bound ends the refinement.
  let evaluated: number = 0;
  function flipping(seconds: number): readonly number[] {
    ++evaluated;
    return [
      0.1 * Math.sin(seconds) +
        (Math.floor(seconds * 1e6) % 2 === 0 ? 0 : 0.005),
    ];
  }
  const flipped: IPrepareHumanAdaptiveKnotsKnots = prepareHumanAdaptiveKnots({
    start: from,
    end: to,
    evaluate: flipping,
    tolerance,
    finest,
  });
  // Halving rounds each width by a few ulps of the span.
  const rounding: number = 1e-12;
  TestValidator.predicate(
    "a flipping span stops at the finest width",
    evaluated === flipped.times.length &&
      flipped.times
        .slice(1)
        .every(
          (t: number, i: number): boolean =>
            t - flipped.times[i]! >= finest - rounding,
        ),
  );

  // 2. A smooth reading.
  function smooth(seconds: number): readonly number[] {
    return [0.1 * Math.sin(seconds), 0.05 * Math.cos(2 * seconds)];
  }
  const free: IPrepareHumanAdaptiveKnotsKnots = prepareHumanAdaptiveKnots({
    start: from,
    end: to,
    evaluate: smooth,
    tolerance,
  });
  const capped: IPrepareHumanAdaptiveKnotsKnots = prepareHumanAdaptiveKnots({
    start: from,
    end: to,
    evaluate: smooth,
    tolerance,
    finest,
  });
  TestValidator.predicate(
    "a converging span keeps its knots",
    free.times.length === capped.times.length &&
      free.times.every((t: number, i: number): boolean =>
        Object.is(t, capped.times[i]),
      ),
  );
}
