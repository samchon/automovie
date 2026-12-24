import { AutoMovieGeometryDenseLinearAlgebraOperations } from "@automovie/geometry";

import type { IWayCondition } from "./IWayCondition";
import type { IWayCurve } from "./IWayCurve";
import { evaluateBeamKernel } from "./evaluateBeamKernel";
import { loadBeam } from "./loadBeam";

/**
 * Find the departures of least squared second derivative, weighted by their costs, that
 * meet all conditions and have value and rate 0 at both ends.
 *
 * It starts from no departure and takes up the condition that would cost most alone.
 * While its force grows, those of the others that hold follow. One whose force comes to
 * 0 no longer holds and is left out. The measure grows with every condition, so none of
 * the finitely many sets comes twice.
 *
 * @reference Goldfarb, Idnani (1983), A numerically stable dual method for solving
 *   strictly convex quadratic programs, Mathematical Programming 27, 1-33.
 * @param ease One over the cost of each freedom.
 * @returns The curve, or `null` when the conditions stand against each other.
 */
export function solveLeastCurve(
  conditions: readonly IWayCondition[],
  ease: Float64Array,
): IWayCurve | null {
  const gram: readonly (readonly number[])[] = conditions.map((one) =>
    conditions.map(
      (other) => one.slope.reduce((sum, slope, k) => sum + slope * other.slope[k]! * ease[k]!, 0) * evaluateBeamKernel(one.share, other.share),
    ),
  );
  const held: number[] = [];
  const forces: number[] = [];
  let measure: number = 0;
  for (;;) {
    const next: number = dearest();
    if (next === -1) return loadBeam(conditions, held, forces, ease, measure);
    if (!hold(next)) return null;
    const grown: number = held.reduce(
      (sum, index, k) => sum + forces[k]! * conditions[index]!.least,
      0,
    );
    if (!(grown > measure)) return null;
    measure = grown;
  }

  /** The missed condition that would cost most alone, the first of equal ones, or -1. */
  function dearest(): number {
    let most: number = 0;
    let next: number = -1;
    for (const [index, { least }] of conditions.entries()) {
      if (held.includes(index)) continue;
      const reached: number = reach(index);
      const missed: number = least - reached;
      if (missed <= ROUNDING * (Math.abs(least) + Math.abs(reached))) continue;
      const dear: number = missed / Math.sqrt(gram[index]![index]!);
      if (dear <= most) continue;
      most = dear;
      next = index;
    }
    return next;
  }

  function reach(index: number): number {
    return held.reduce(
      (sum, other, k) => sum + forces[k]! * gram[index]![other]!,
      0,
    );
  }

  /** Raise the force of one condition until it holds, or find that nothing lets it hold. */
  function hold(next: number): boolean {
    const own: number = gram[next]![next]!;
    let missed: number = conditions[next]!.least - reach(next);
    let force: number = 0;
    for (;;) {
      const follow: readonly number[] | null = held.length === 0
        ? []
        : AutoMovieGeometryDenseLinearAlgebraOperations.solveDenseSystem(
            held.map((one) => held.map((other) => gram[one]![other]!)),
            held.map((one) => gram[one]![next]!),
          );
      if (follow === null) return false;
      const stiffness: number = own -
        follow.reduce((sum, part, k) => sum + part * gram[next]![held[k]!]!, 0);
      const whole: number = stiffness > DEPENDENT * own
        ? missed / stiffness
        : Infinity;
      let step: number = whole;
      let leaving: number = -1;
      for (const [k, part] of follow.entries()) {
        if (part <= 0 || forces[k]! / part >= step) continue;
        step = forces[k]! / part;
        leaving = k;
      }
      if (step === Infinity) return false;
      for (const [k, part] of follow.entries()) forces[k]! -= step * part;
      force += step;
      if (leaving === -1) {
        held.push(next);
        forces.push(force);
        return true;
      }
      missed -= step * stiffness;
      held.splice(leaving, 1);
      forces.splice(leaving, 1);
    }
  }
}
/** Share of what is asked below which a miss is rounding. */
const ROUNDING: number = 1e-9;

/** Share of its own stiffness below which a condition says nothing beside those that hold. */
const DEPENDENT: number = 1e-12;
