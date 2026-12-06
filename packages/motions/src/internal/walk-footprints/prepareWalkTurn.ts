import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

import type { IWalkStepsFootprintsHeading } from "./IWalkStepsFootprintsHeading";
import type { IWalkTurnSpan } from "./IWalkTurnSpan";

/**
 * Prepares the pelvis heading in degrees over footfall times in seconds.
 *
 * At each heel strike the pelvis faces midway between the planted feet, limiting
 * hip rotation. Between the knots the heading follows a monotone piecewise
 * cubic (Fritsch and Butland 1984): continuous with its rate, never overshooting
 * a knot, and constant wherever the knots are, so a straight walk keeps its
 * heading. Outside the knots the first and the last heading hold.
 *
 * Parameter knots: The headings in degrees at ascending seconds, unwrapped so
 * neighbours never differ by a full turn; at least one.
 * Returns: The heading at an instant, degrees.
 */
export function prepareWalkTurn(
  knots: readonly IWalkStepsFootprintsHeading[],
): (t: number) => number {
  function slope(i: number): number {
    return (
      (knots[i + 1]!.yaw - knots[i]!.yaw) /
      Math.max(1e-9, knots[i + 1]!.time - knots[i]!.time)
    );
  }
  const rates: readonly number[] = knots.map(
    (_: unknown, i: number): number => {
      // The heading rests at both ends, and at any knot where it reverses.
      if (i === 0 || i === knots.length - 1) return 0;
      const before: number = slope(i - 1);
      const after: number = slope(i);
      if (before * after <= 0) return 0;

      // The weighted harmonic mean of the two slopes keeps each span monotone.
      const left: number = knots[i]!.time - knots[i - 1]!.time;
      const right: number = knots[i + 1]!.time - knots[i]!.time;
      const a: number = 2 * right + left;
      const b: number = right + 2 * left;
      return (a + b) / (a / before + b / after);
    },
  );
  const spans: readonly IWalkTurnSpan[] = knots.slice(1).map(
    (knot: IWalkStepsFootprintsHeading, i: number): IWalkTurnSpan => ({
      start: knots[i]!,
      end: knot,
      length: knot.time - knots[i]!.time,
      startRate: rates[i]!,
      endRate: rates[i + 1]!,
    }),
  );
  // The index of the span that holds a second, the later one at a shared knot.
  const spanAt: (t: number) => number = AutoMovieEngineKeyframeSearch.prepareSegment(
    knots.length,
    (index: number): number => knots[index]!.time,
    "next",
  );
  const start: IWalkStepsFootprintsHeading = knots[0]!;
  const end: IWalkStepsFootprintsHeading = knots.at(-1)!;
  return (t: number): number => {
    if (t <= start.time) return start.yaw;
    if (t >= end.time) return end.yaw;
    const span: IWalkTurnSpan = spans[spanAt(t)]!;
    const h: number = span.length;
    if (h < 1e-9) return span.end.yaw;
    const u: number = (t - span.start.time) / h;
    const square: number = u ** 2;
    const cube: number = u ** 3;

    // The cubic Hermite basis over the span.
    return (
      (2 * cube - 3 * square + 1) * span.start.yaw +
      (cube - 2 * square + u) * h * span.startRate +
      (-2 * cube + 3 * square) * span.end.yaw +
      (cube - square) * h * span.endRate
    );
  };
}
