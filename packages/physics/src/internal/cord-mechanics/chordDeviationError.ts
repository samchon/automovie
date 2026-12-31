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
 * folded-corner bound `p / 2` applies continuously. The result is rounded up.
 *
 * It also bounds the miss of a curve of length `p`. The tangent at its farthest
 * point is parallel to the chord and turns by at most `κ t` over a length `t`, so
 * that point lies at most `R (1 - cos(κ p / 2))` away, and never beyond `p / 2`.
 * A chord longer than half a turn says nothing of the length of its curve.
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
  // An unbounded piece of a straight cord still misses nothing.
  if (curvature === 0) return 0;
  const half: number = piece / 2;
  if (curvature === Infinity) return half;
  // The slope of the sagitta is unbounded near a ratio of one, so round the ratio up first.
  const ratio: number = half * curvature * (1 + 2 * Number.EPSILON);
  if (ratio >= 1) return half;
  // Six roundings remain, together under four ulps.
  return ((half * ratio) / (1 + Math.sqrt((1 - ratio) * (1 + ratio)))) *
    (1 + 4 * Number.EPSILON);
}
