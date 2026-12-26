import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";
import { measureProperty } from "../findings/measureProperty";

/**
 * Longest chord length that keeps the exact circular-arc sagitta error bound
 * at or below `deviation`.
 *
 * Inverting `δ = R - √(R² - (p / 2)²)` for `δ < R = 1 / κ` gives the exact
 * chord length `p = 2 √(δ (2 R - δ)) = 2 √(δ (2 - δ κ) / κ)`. When `δ κ >= 1`
 * (or `curvature = Infinity`), the folded-corner bound `p / 2 <= δ` yields
 * `2 δ`. A straight cord (`curvature = 0`) sets no finite length bound
 * (`Infinity`).
 *
 * @reference Coxeter, Introduction to Geometry, 2nd ed., Wiley, 1969:
 *   chord length `2 √(δ (2 R - δ))` for a circular arc of sagitta `δ`.
 */
export function chordPieceForDeviation(
  props: AutoMoviePhysicsCordMechanics.IChordPieceProps,
): IAutoMovieStagingResult<number> {
  const { curvature, deviation } = props;
  if (curvature === 0 && deviation > 0 && deviation < Infinity)
    return { success: true, value: Infinity };
  return measureProperty(
    "AutoMoviePhysicsCordMechanics.pieceLengthForDeviation",
    [
      ...(curvature === Infinity ? [] : [["curvature", curvature, "1/m", "nonnegative"]] as const),
      ["deviation", deviation, "m", "positive"],
    ],
    () => {
      const ratio: number = deviation * curvature;
      if (ratio >= 1) return 2 * deviation;
      // Separate the roots to avoid overflow or underflow of the quotient.
      return 2 * Math.sqrt(2 - ratio) * (Math.sqrt(deviation) / Math.sqrt(curvature));
    },
    "positive",
  );
}
