import type { IAutoMovieMotionHumanColliders, IAutoMovieMotionHumanAuditTangleModel } from "@automovie/interface";
import type { AutoMovieEnginePhysicsGjkTypes } from "@automovie/engine";
import { AutoMovieEnginePhysics } from "@automovie/engine";

/*
 * How far two placed segments stand clear of each other's probes, both ways:
 * the least distance between their shapes less the larger of their probes'
 * offsets, so no probe of either lies inside the other while it is positive,
 * nor enters it while the two travel less than it. Negative infinity where
 * their shapes meet.
 * Parameter aPart: One segment of the tangle model.
 * Parameter bPart: The other.
 * Returns: The reader of the metres from the two segments, placed.
 */
export function prepareHumanLinkCertificateClearance(
  aPart: IAutoMovieMotionHumanAuditTangleModel.IPart,
  bPart: IAutoMovieMotionHumanAuditTangleModel.IPart,
): (
  a: IAutoMovieMotionHumanColliders.IPlaced,
  b: IAutoMovieMotionHumanColliders.IPlaced,
) => number {
  const offset: number = Math.max(aPart.offset, bPart.offset);
  const gjk: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeGjk> =
    AutoMovieEnginePhysics.preparePhysicalShapeGjk(offset);
  return (
    a: IAutoMovieMotionHumanColliders.IPlaced,
    b: IAutoMovieMotionHumanColliders.IPlaced,
  ): number => {
    const theirs: AutoMovieEnginePhysicsGjkTypes.ISolid[] = b.shapes.map(
      (
        shape: IAutoMovieMotionHumanColliders.IPlaced["shapes"][number],
      ): AutoMovieEnginePhysicsGjkTypes.ISolid =>
        AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape)(b.pose),
    );
    let least: number = Infinity;
    for (const shape of a.shapes) {
      const solid: AutoMovieEnginePhysicsGjkTypes.ISolid =
        AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape)(a.pose);
      for (const other of theirs) {
        least = Math.min(least, gjk(solid, other).lower - offset);
        if (least <= 0) return least;
      }
    }
    return least;
  };
}
