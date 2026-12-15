import { AutoMovieCoreMotionSampling } from "@automovie/core";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { polynomialThroughReads } from "../prepared-tracks/polynomialThroughReads";
import { prepareReadPreparedScalar } from "../prepared-track-sampling/prepareReadPreparedScalar";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";

/**
 * Add a minimum-jerk excursion between two fixed instants.
 *
 * Flash and Hogan (1985) give the quintic with zero velocity and acceleration
 * at each stop. Its sum with each keyed wrist polynomial is still at most
 * quintic. Splitting at both sets of knots leaves the original tangents intact.
 * A correction at the last instant stays there through the end of a hold.
 */
export function bendPickUpCurve(
  source: IAutoMovieMotionHumanPreparedCurve,
  start: number,
  peak: number,
  end: number,
  change: readonly number[],
): IAutoMovieMotionHumanPreparedCurve {
  if (change.every((x: number): boolean => x === 0)) return source;
  const { share }: AutoMovieCoreMotionSampling.IMinimumJerk =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  const scalar: ReturnType<typeof prepareReadPreparedScalar> | undefined =
    source.width === 1 ? prepareReadPreparedScalar(source) : undefined;
  const vector: ReturnType<typeof prepareReadPreparedVector> | undefined =
    source.width === 3 ? prepareReadPreparedVector(source) : undefined;
  const times: number[] = [...new Set([...source.times, start, peak, end])]
    .sort((a: number, b: number): number => a - b);
  const coefficients: number[] = [];
  for (let i: number = 1; i < times.length; ++i) {
    const a: number = times[i - 1]!;
    const b: number = times[i]!;
    if (source.stops === undefined && (b <= start || (a >= end && peak !== end))) {
      const original: number = source.times.indexOf(a);
      if (original >= 0 && source.times[original + 1] === b) {
        for (let j: number = 0; j < source.width; ++j) {
          const first: number = (original * source.width + j) * (source.degree + 1);
          for (let k: number = 0; k <= 5; ++k)
            coefficients.push(k <= source.degree ? source.coefficients[first + k]! : 0);
        }
        continue;
      }
    }
    const span: number = b - a;
    const values: number[][] = change.map((): number[] => []);
    for (let k: number = 0; k <= 5; ++k) {
      const t: number = k === 5 ? b : a + (k * span) / 5;
      const weight: number = t <= start ? 0
        : t < peak ? share((t - start) / (peak - start))
        : peak === end ? 1
        : t >= end ? 0 : share((end - t) / (end - peak));
      if (vector !== undefined) {
        const { x, y, z } = vector(t);
        values[0]!.push(x + weight * change[0]!);
        values[1]!.push(y + weight * change[1]!);
        values[2]!.push(z + weight * change[2]!);
      } else values[0]!.push(scalar!(t) + weight * change[0]!);
    }
    for (const row of values)
      coefficients.push(...polynomialThroughReads(row, span));
  }
  return { times, coefficients, width: source.width, degree: 5 };
}
