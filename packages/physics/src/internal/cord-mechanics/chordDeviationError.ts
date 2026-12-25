import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";

/**
 * Bound the maximum chord-to-curve sagitta deviation of a polygonal cord of
 * segment length `piece` along a curve of maximum curvature `curvature`.
 *
 * A chord of length `p` misses an arc of curvature `κ` by `p² κ / 8`, and a
 * folded corner lies within `p / 2` of an endpoint, so `min(p / 2, p² κ / 8)`
 * bounds the deviation everywhere, including `curvature = Infinity`.
 */
export function chordDeviationError(
  props: AutoMoviePhysicsCordMechanics.IChordErrorProps,
): number {
  const { curvature, piece } = props;
  if (!(piece > 0) || !(curvature > 0)) return 0;
  return Math.min(piece / 2, (piece * piece * curvature) / 8);
}
