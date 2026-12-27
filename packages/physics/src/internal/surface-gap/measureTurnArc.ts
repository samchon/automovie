import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ICrossingSlot } from "../surface-crossing/ICrossingSlot";
import type { IGapTurn } from "./IGapTurn";
import { isUnbent } from "./isUnbent";
import { readGapTurn } from "./readGapTurn";

/**
 * Metres by which a point of a surface leaves the straight line between its two places.
 *
 * An unbent one turns, and the arc of a point rises above its chord by at most the radius times
 * one less the cosine of half the angle. The vertices of a bent one are taken to go straight.
 *
 * @returns The height, or `null` where no even turn leads from one place to the other.
 */
export function measureTurnArc([from, to]: readonly [ICrossingSlot, ICrossingSlot]): number | null {
  if (!isUnbent(from) || !isUnbent(to)) return 0;
  const turn: IGapTurn | null = readGapTurn(from.extent, from.place, to.place);
  return turn === null
    ? null
    : turn.radius * (1 - AutoMovieGeometryMath.cos(turn.angle / 2)) + turn.off;
}
