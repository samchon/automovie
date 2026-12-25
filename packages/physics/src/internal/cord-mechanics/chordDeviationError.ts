import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";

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
): number {
  const { curvature, piece } = props;
  if (
    !(piece > 0) ||
    !Number.isFinite(piece) ||
    !(curvature > 0) ||
    Number.isNaN(curvature)
  )
    return 0;
  const half: number = piece / 2;
  if (!Number.isFinite(curvature)) return half;
  const ratio: number = half * curvature;
  if (ratio >= 1) return half;
  return (half * ratio) / (1 + Math.sqrt(1 - ratio * ratio));
}
