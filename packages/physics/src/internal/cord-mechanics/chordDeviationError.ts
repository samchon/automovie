import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";
import { measureProperty } from "../findings/measureProperty";

/**
 * Bound the maximum chord-to-curve sagitta deviation of a polygonal cord of
 * chord length `piece` along a curve of maximum curvature `curvature`.
 *
 * For a circular arc of radius `R = 1 / κ` subtended by a chord of length
 * `p <= 2 R`, the exact sagitta is `R - √(R² - (p / 2)²)`, written without
 * subtractive cancellation as `(h² κ) / (1 + √(1 - (h κ)²))` with `h = p / 2`.
 * When `h κ >= 1` (including a folded corner at `curvature = Infinity`), the
 * folded-corner bound `p / 2` applies continuously.
 *
 * @reference Coxeter, Introduction to Geometry, 2nd ed., Wiley, 1969:
 *   circular-arc sagitta `R - √(R² - (p / 2)²)` for a chord of length `p`.
 */
export function chordDeviationError(
  props: AutoMoviePhysicsCordMechanics.IChordErrorProps,
): IAutoMovieStagingResult<number> {
  const { curvature, piece } = props;
  const valid = curvature >= 0 && piece >= 0;
  const value = valid ? calculate(curvature, piece) : 0;
  // A valid measurement may overflow or lose a positive result to underflow.
  if (valid && (value > 0 || (value === 0 && (piece === 0 || curvature === 0))) && value < Infinity)
    return { success: true, value };
  return measureProperty(
    "AutoMoviePhysicsCordMechanics.chordError",
    [
      ...(curvature === Infinity ? [] : [["curvature", curvature, "1/m", "nonnegative"]] as const),
      ["piece", piece, "m", "nonnegative"],
    ],
    () => value,
    piece === 0 || curvature === 0 ? "nonnegative" : "positive",
  );
}

function calculate(curvature: number, piece: number): number {
  const half: number = piece / 2;
  if (curvature === Infinity) return half;
  const ratio: number = half * curvature;
  if (ratio >= 1) return half;
  return (half * ratio) / (1 + Math.sqrt(1 - ratio * ratio));
}
