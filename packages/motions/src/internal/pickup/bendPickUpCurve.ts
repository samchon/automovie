import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { prepareFindPreparedSegment } from "../prepared-track-sampling/prepareFindPreparedSegment";
import { pickUpCurveTerms } from "./pickUpCurveTerms";

/**
 * Add a minimum-jerk excursion between two fixed instants.
 *
 * Flash and Hogan (1985) give the quintic with zero velocity and acceleration
 * at each stop. Adding it directly preserves higher-degree inputs.
 * Splitting at both sets of knots leaves the original tangents intact.
 * A correction at the last instant stays there through the end of a hold.
 */
export function bendPickUpCurve(
  source: IAutoMovieMotionHumanPreparedCurve,
  start: number,
  peak: number,
  end: number,
  change: readonly number[],
  retain?: (axis: number, row: number[], weight: number[]) => void,
): IAutoMovieMotionHumanPreparedCurve {
  if (change.every((x: number): boolean => x === 0)) return source;
  const find: (t: number) => number = prepareFindPreparedSegment(source);
  const degree: 5 | 6 = source.degree === 6 ? 6 : 5;
  const pulse: IAutoMovieMotionHumanPreparedCurve = {
    times: peak === end ? [start, peak] : [start, peak, end],
    stops: peak === end ? [0, 1] : [0, 1, 0],
    width: 1,
    degree: 5,
    coefficients: [],
  };
  const times: number[] = [...new Set([...source.times, start, peak, end])]
    .sort((a: number, b: number): number => a - b);
  const coefficients: number[] = [];
  for (let i: number = 1; i < times.length; ++i) {
    const a: number = times[i - 1]!;
    const weight: number[] = a < start
      ? [0]
      : a >= end
        ? [peak === end ? 1 : 0]
        : pickUpCurveTerms(pulse, a < peak ? 0 : 1, 0, a);
    const segment: number = find(a);
    const held: boolean = a < source.times[0]! || a >= source.times.at(-1)!;
    const origin: number = Math.min(
      Math.max(a, source.times[0]!),
      source.times.at(-1)!,
    );
    for (let j: number = 0; j < source.width; ++j) {
      const row: number[] = pickUpCurveTerms(source, segment, j, origin);
      if (held) row.length = 1;
      retain?.(j, row, weight);
      for (let k: number = 0; k <= degree; ++k)
        coefficients.push((row[k] ?? 0) + (weight[k] ?? 0) * change[j]!);
    }
  }
  return { times, coefficients, width: source.width, degree };
}
