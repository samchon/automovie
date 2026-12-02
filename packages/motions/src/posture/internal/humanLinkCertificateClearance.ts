import {
  AutoMovieEnginePhysics,
  type AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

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
): ReturnType<typeof prepareHumanLinkCertificatePair> {
  return prepareHumanLinkCertificatePair(
    prepareHumanLinkCertificateSegment(aPart),
    prepareHumanLinkCertificateSegment(bPart),
  );
}

/* One model segment's probe offset and solid readers in collider order. */
export function prepareHumanLinkCertificateSegment(
  part: IAutoMovieMotionHumanAuditTangleModel.IPart,
): { offset: number; solids: readonly ISolid[] } {
  return { offset: part.offset, solids: part.shapes.map(prepareSolid) };
}

/* Bind the pair's certificate to two prepared segments. */
export function prepareHumanLinkCertificatePair(
  one: ReturnType<typeof prepareHumanLinkCertificateSegment>,
  other: ReturnType<typeof prepareHumanLinkCertificateSegment>,
): (
  a: IAutoMovieMotionHumanColliders.IPlaced,
  b: IAutoMovieMotionHumanColliders.IPlaced,
) => number {
  const offset: number = Math.max(one.offset, other.offset);
  const gjk: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeGjk> =
    AutoMovieEnginePhysics.preparePhysicalShapeGjk(offset);
  // Model and placements use the same ordered collider profile.
  return (
    a: IAutoMovieMotionHumanColliders.IPlaced,
    b: IAutoMovieMotionHumanColliders.IPlaced,
  ): number => {
    const theirs: AutoMovieEnginePhysicsGjkTypes.ISolid[] = other.solids.map(
      (solid: ISolid): AutoMovieEnginePhysicsGjkTypes.ISolid => solid(b.pose),
    );
    let least: number = Infinity;
    for (const solidAt of one.solids) {
      const solid: AutoMovieEnginePhysicsGjkTypes.ISolid = solidAt(a.pose);
      for (const target of theirs) {
        least = Math.min(least, gjk(solid, target).lower - offset);
        if (least <= 0) return least;
      }
    }
    return least;
  };
}

type ISolid = ReturnType<
  typeof AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid
>;

/*
 * Keep a malformed solid's refusal at the ordered read that reaches it.
 */
function prepareSolid(shape: IAutoMoviePhysicalShape): ISolid {
  try {
    return AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape);
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
}
