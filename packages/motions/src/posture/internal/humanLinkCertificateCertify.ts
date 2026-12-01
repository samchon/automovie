import type { AutoMovieEnginePhysicsGjkTypes } from "@automovie/engine";
import { AutoMovieEnginePhysics } from "@automovie/engine";

/*
 * A lower bound on the signed distance from every probe of a segment to a
 * convex shape. A cast, the solid the segment's shapes sweep between two read
 * waypoints widened by their stray (`AutoMovieEnginePhysics.physicalShapeGjkCast`), bounds every
 * probe over the interval the same way. Where the solids meet, no bound is
 * given.
 * Parameter solids: The segment's shapes as solids, or their casts.
 * Parameter offset: How far the segment's probes lie outside its own shapes, at
 * most, metres (`IAutoMovieMotionHumanAuditTangleModel.IPart.offset`).
 * Parameter shape: The shape read against, a solid.
 * Parameter floor: The bound the caller asks whether the pair keeps, metres: the
 * reading stops once it is settled.
 * Returns: Metres; negative infinity where the solids meet.
 */
export function humanLinkCertificateCertify(
  solids: readonly AutoMovieEnginePhysicsGjkTypes.ISolid[],
  offset: number,
  shape: AutoMovieEnginePhysicsGjkTypes.ISolid,
  floor: number,
): number {
  let least: number = Infinity;
  for (const solid of solids) {
    least = Math.min(
      least,
      AutoMovieEnginePhysics.physicalShapeGjk(solid, shape, floor + offset)
        .lower - offset,
    );
    if (least < floor) return least;
  }
  return least;
}
