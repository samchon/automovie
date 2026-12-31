import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";
import { measureProperty } from "../findings/measureProperty";

/**
 * Longest chord length that keeps the exact circular-arc sagitta error bound
 * at or below `deviation`, rounded down.
 *
 * Inverting `δ = R - √(R² - (p / 2)²)` for `δ < R = 1 / κ` gives the exact
 * chord length `p = 2 √(δ (2 R - δ)) = 2 √(δ (2 - δ κ) / κ)`. When `δ κ >= 1`
 * (or `curvature = Infinity`), the folded-corner bound `p / 2 <= δ` yields
 * `2 δ`. A straight cord (`curvature = 0`) or an unbounded deviation sets no
 * finite length bound (`Infinity`).
 *
 * @reference Coxeter, Introduction to Geometry, 2nd ed., Wiley, 1969:
 *   chord length `2 √(δ (2 R - δ))` for a circular arc of sagitta `δ`.
 */
export function chordPieceForDeviation(
  props: AutoMoviePhysicsCordMechanics.IChordPieceProps,
): IAutoMovieStagingResult<number> {
  const { curvature, deviation } = props;
  if ((curvature === 0 && deviation > 0) || (curvature >= 0 && deviation === Infinity))
    return { success: true, value: Infinity };
  const valid = curvature > 0 && deviation > 0;
  const value = valid ? calculate(curvature, deviation) : 0;
  // A valid measurement may overflow or lose a positive result to underflow.
  if (valid && value > 0 && value < Infinity)
    return { success: true, value };
  return measureProperty(
    "AutoMoviePhysicsCordMechanics.pieceLengthForDeviation",
    [
      ...(curvature === Infinity ? [] : [["curvature", curvature, "1/m", "nonnegative"]] as const),
      ["deviation", deviation, "m", "positive"],
    ],
    () => value,
    "positive",
  );
}

function calculate(curvature: number, deviation: number): number {
  const ratio: number = deviation * curvature;
  if (ratio >= 1) return 2 * deviation;
  const square = deviation / curvature;
  const minNormal = Number.MIN_VALUE / Number.EPSILON;
  if (square >= minNormal && square <= Number.MAX_VALUE / 2)
    return 2 * Math.sqrt((2 - ratio) * square) * INWARD;
  // Separate the roots to avoid overflow or underflow of the quotient.
  return 2 * Math.sqrt(2 - ratio) * (Math.sqrt(deviation) / Math.sqrt(curvature)) * INWARD;
}

/** Either branch rounds at most eight times, by half an ulp each. */
const INWARD: number = 1 - 4 * Number.EPSILON;
