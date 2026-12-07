import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  IAutoMovieRecoverySqpMix,
  IAutoMovieSimplexAtom,
} from "@automovie/interface";

import {
  isRecoveryCameraArithmeticOverflow,
} from "../camera-calibration/isRecoveryCameraArithmeticOverflow";

/**
 * Try the nominal physical blend of the untilted and tilted steps. If it
 * violates an original row, try a larger weight supported by all rows and
 * return the resulting step or a refusal. Use the objective descent and each
 * original constraint offset in the caller's chart.
 */
export function mixRecoveryFeasibleSqpStep(
  rows: readonly IAutoMovieSimplexAtom[],
  sqp: readonly number[],
  tilted: readonly number[],
  nominal: number,
): IAutoMovieRecoverySqpMix {
  /**
   * Try nominal physical mixing, then one original-row-supported coefficient. The
   * numerical branch is not the ideal cubic-rate mixture. Its operation- scaled
   * margin chooses a new vector, never an allowance on that vector's rows.
   */
  const result: IAutoMovieRecoverySqpMix = {
    step: null,
    weight: nominal,
    numericalAttempted: false,
    numericalSupported: false,
  };
  function candidate(weight: number): number[] | null {
    const step: number[] = sqp.map(
      (value: number, at: number): number =>
        (1 - weight) * value + weight * tilted[at]!,
    );
    if (step.some(isRecoveryCameraArithmeticOverflow)) return null;
    for (let at: number = 0; at < rows.length; at++) {
      const row: IAutoMovieSimplexAtom = rows[at]!;
      let slope: number = 0;
      for (let entry: number = 0; entry < row.indices.length; entry++)
        slope += row.values[entry]! * step[row.indices[entry]!]!;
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
  for (const row of rows) {
    let first: number = -row.offset,
      second: number = -row.offset;
    let magnitude: number = 2 * Math.abs(row.offset);
    for (let entry: number = 0; entry < row.indices.length; entry++) {
      const a: number = row.values[entry]! * sqp[row.indices[entry]!]!;
      const b: number = row.values[entry]! * tilted[row.indices[entry]!]!;
      first += a;
      second += b;
      magnitude = AutoMovieEngineMath.adjacentFloat64(
        magnitude + Math.abs(a) + Math.abs(b),
        true,
      );
    }
    const operations: number = 4 * row.indices.length + 16;
    const product: number = operations * (Number.EPSILON / 2);
    const gamma: number = AutoMovieEngineMath.adjacentFloat64(
      product / AutoMovieEngineMath.adjacentFloat64(1 - product, false),
      true,
    );
    const margin: number = AutoMovieEngineMath.adjacentFloat64(
      gamma * magnitude + operations * Number.MIN_VALUE,
      true,
    );
    const difference: number = second - first;
    if ([first, second, margin, difference].some(isRecoveryCameraArithmeticOverflow) || product >= 1)
      return result;
    if (difference < 0) {
      if (first > -margin)
        lower = Math.max(
          lower,
          AutoMovieEngineMath.adjacentFloat64(
            (first + margin) / -difference,
            true,
          ),
        );
    } else if (difference > 0)
      upper = Math.min(
        upper,
        AutoMovieEngineMath.adjacentFloat64(
          (-margin - first) / difference,
          false,
        ),
      );
    else if (first > -margin) return result;
  }
  if (lower <= nominal || lower >= 1 || lower > upper) return result;
  result.weight = lower;
  result.step = candidate(lower);
  result.numericalSupported = result.step !== null;
  return result;
}
