import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";

/**
 * Longest chord length that keeps the sagitta error bound
 * `min(p / 2, p² κ / 8)` at or below `deviation`.
 *
 * Inverting both branches yields `max(2 δ, √(8 δ / κ))`. A straight cord
 * (`curvature <= 0`) sets no finite length bound (`Infinity`).
 */
export function chordPieceForDeviation(
  props: AutoMoviePhysicsCordMechanics.IChordPieceProps,
): number {
  const { curvature, deviation } = props;
  if (!(deviation > 0)) return 0;
  if (!(curvature > 0)) return Infinity;
  return Math.max(2 * deviation, Math.sqrt((8 * deviation) / curvature));
}
