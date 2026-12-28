import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IGapTurn } from "./IGapTurn";

/**
 * Metres by which a point of a turning surface leaves the straight line between its two places.
 *
 * The arc of a point rises above its chord by at most the radius times one less the cosine of
 * half the angle.
 *
 * @param turn The motion, or `null` where no even turn leads from one place to the other.
 * @returns The height, or `null` without a motion.
 */
export function measureTurnArc(turn: IGapTurn | null): number | null {
  return turn === null
    ? null
    : turn.radius * (1 - AutoMovieGeometryMath.cos(turn.angle / 2)) + turn.off;
}
