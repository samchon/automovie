import type { IAutoMovieMotionHumanColliders, IAutoMovieMotionHumanAuditTangleModel } from "@automovie/interface";
import type { AutoMovieEnginePhysicsGjkTypes } from "@automovie/engine";
import { AutoMovieEnginePhysics } from "@automovie/engine";

/*
 * How far two placed segments stand clear of each other's probes, both ways:
 * the least distance between their shapes less the larger of their probes'
 * offsets, so no probe of either lies inside the other while it is positive,
 * nor enters it while the two travel less than it. Negative infinity where
 * their shapes meet.
 * Parameter a: One segment, placed.
 * Parameter aPart: Its segment of the tangle model.
 * Parameter b: The other, placed.
 * Parameter bPart: Its segment of the tangle model.
 * Returns: Metres.
 */
export function humanLinkCertificateClearance(
  a: IAutoMovieMotionHumanColliders.IPlaced,
  aPart: IAutoMovieMotionHumanAuditTangleModel.IPart,
  b: IAutoMovieMotionHumanColliders.IPlaced,
  bPart: IAutoMovieMotionHumanAuditTangleModel.IPart,
): number {
  const offset: number = Math.max(aPart.offset, bPart.offset);
  const theirs: AutoMovieEnginePhysicsGjkTypes.ISolid[] = b.shapes.map(
    (
      shape: IAutoMovieMotionHumanColliders.IPlaced["shapes"][number],
    ): AutoMovieEnginePhysicsGjkTypes.ISolid =>
      AutoMovieEnginePhysics.physicalShapeGjkSolid(b.pose, shape),
  );
  let least: number = Infinity;
  for (const shape of a.shapes) {
    const solid: AutoMovieEnginePhysicsGjkTypes.ISolid =
      AutoMovieEnginePhysics.physicalShapeGjkSolid(a.pose, shape);
    for (const other of theirs) {
      least = Math.min(
        least,
        AutoMovieEnginePhysics.physicalShapeGjk(solid, other, offset).lower -
          offset,
      );
      if (least <= 0) return least;
    }
  }
  return least;
}
