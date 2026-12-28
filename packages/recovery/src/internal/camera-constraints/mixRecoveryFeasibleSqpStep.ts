import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieSimplexAtom,
} from "@automovie/interface";
import type { IAutoMovieRecoverySqpMix } from "../contracts";

import {
  isRecoveryCameraArithmeticOverflow,
} from "../camera-calibration/isRecoveryCameraArithmeticOverflow";

/**
 * Blend the untilted and tilted SQP steps in the caller's chart.
 *
 * The blend takes the nominal physical weight, or one larger weight that every
 * original row supports. The first row is the objective's descent and each
 * later row an original constraint with its offset. When the nominal blend
 * violates a row, an operation-scaled rounding margin chooses the smallest
 * supported larger weight. The margin selects a new step and never relaxes a
 * row. This numerical branch is not the ideal cubic-rate mixture.
 *
 * @param rows The objective row, then the original constraint rows.
 * @param sqp The untilted step.
 * @param tilted The tilted step.
 * @param nominal The nominal physical weight of the tilted step.
 * @returns The accepted step or `null`, its weight, and whether the numerical
 *   weight was attempted and supported.
 */
export function mixRecoveryFeasibleSqpStep(
  rows: readonly IAutoMovieSimplexAtom[],
  sqp: readonly number[],
  tilted: readonly number[],
  nominal: number,
): IAutoMovieRecoverySqpMix {
  const result: IAutoMovieRecoverySqpMix = {
    step: null,
    weight: nominal,
    numericalAttempted: false,
    numericalSupported: false,
  };
  function candidate(weight: number): number[] | null {
    const len: number = sqp.length;
    const oneMinusWeight: number = 1 - weight;
    const step: number[] = new Array<number>(len);
    for (let at: number = 0; at < len; at++) {
      const val: number = oneMinusWeight * sqp[at]! + weight * tilted[at]!;
      if (isRecoveryCameraArithmeticOverflow(val)) return null;
      step[at] = val;
    }
    for (let at: number = 0; at < rows.length; at++) {
      const row: IAutoMovieSimplexAtom = rows[at]!;
      const indices: readonly number[] = row.indices;
      const values: readonly number[] = row.values;
      let slope: number = 0;
      for (let entry: number = 0; entry < indices.length; entry++)
        slope += values[entry]! * step[indices[entry]!]!;
      if (
        isRecoveryCameraArithmeticOverflow(slope) ||
        (at === 0
          ? slope >= 0
          : slope > row.offset || (row.offset === 0 && slope >= 0))
      )
        return null;
    }
    return step;
  }
  result.step = candidate(nominal);
  if (result.step !== null) return result;
  result.numericalAttempted = true;
  let lower: number = nominal,
    upper: number = 1;
  const adjacentFloat64 = AutoMovieGeometryMath.adjacentFloat64;
  for (let r: number = 0; r < rows.length; r++) {
    const row: IAutoMovieSimplexAtom = rows[r]!;
    const indices: readonly number[] = row.indices;
    const values: readonly number[] = row.values;
    let first: number = -row.offset,
      second: number = -row.offset;
    let magnitude: number = 2 * Math.abs(row.offset);
    for (let entry: number = 0; entry < indices.length; entry++) {
      const idx: number = indices[entry]!;
      const v: number = values[entry]!;
      const a: number = v * sqp[idx]!;
      const b: number = v * tilted[idx]!;
      first += a;
      second += b;
      magnitude = adjacentFloat64(
        magnitude + Math.abs(a) + Math.abs(b),
        true,
      );
    }
    const operations: number = 4 * indices.length + 16;
    const product: number = operations * (Number.EPSILON / 2);
    const gamma: number = adjacentFloat64(
      product / adjacentFloat64(1 - product, false),
      true,
    );
    const margin: number = adjacentFloat64(
      gamma * magnitude + operations * Number.MIN_VALUE,
      true,
    );
    const difference: number = second - first;
    if (
      isRecoveryCameraArithmeticOverflow(first) ||
      isRecoveryCameraArithmeticOverflow(second) ||
      isRecoveryCameraArithmeticOverflow(margin) ||
      isRecoveryCameraArithmeticOverflow(difference) ||
      product >= 1
    )
      return result;
    if (difference < 0) {
      if (first > -margin)
        lower = Math.max(
          lower,
          adjacentFloat64((first + margin) / -difference, true),
        );
    } else if (difference > 0)
      upper = Math.min(
        upper,
        adjacentFloat64((-margin - first) / difference, false),
      );
    else if (first > -margin) return result;
  }
  if (lower <= nominal || lower >= 1 || lower > upper) return result;
  result.weight = lower;
  result.step = candidate(lower);
  result.numericalSupported = result.step !== null;
  return result;
}
