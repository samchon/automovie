import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";

/**
 * Longest chord length that keeps the exact circular-arc sagitta error bound
 * at or below `deviation`.
 *
 * Inverting `δ = R - √(R² - (p / 2)²)` for `δ < R = 1 / κ` gives the exact
 * chord length `p = 2 √(δ (2 R - δ)) = 2 √(δ (2 - δ κ) / κ)`. When `δ κ >= 1`
 * (or `curvature = Infinity`), the folded-corner bound `p / 2 <= δ` yields
 * `2 δ`. A straight cord (`curvature <= 0`) sets no finite length bound
 * (`Infinity`).
 *
 * @reference Coxeter, Introduction to Geometry, 2nd ed., Wiley, 1969:
 *   chord length `2 √(δ (2 R - δ))` for a circular arc of sagitta `δ`.
 */
export function chordPieceForDeviation(
  props: AutoMoviePhysicsCordMechanics.IChordPieceProps,
): number {
  const { curvature, deviation } = props;
  if (
    !(deviation > 0) ||
    !Number.isFinite(deviation) ||
    Number.isNaN(curvature)
  )
    return 0;
  if (!(curvature > 0)) return Infinity;
  if (!Number.isFinite(curvature)) return 2 * deviation;
  const ratio: number = deviation * curvature;
  if (ratio >= 1) return 2 * deviation;
  // Factor the square root as √(2 - δκ) · (√δ / √κ) so extreme scales
  // (e.g. δ = 1e200, κ = 1e-201) neither overflow nor underflow prematurely.
  return 2 * Math.sqrt(2 - ratio) * (Math.sqrt(deviation) / Math.sqrt(curvature));
}
