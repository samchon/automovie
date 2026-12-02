import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShapeNearest,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareHumanPlacedColliderDistance } from "./HumanColliderDistance";
import type { IHumanColliderPlacementPlaced } from "./IHumanColliderPlacementPlaced";
import { prepareHumanColliderPlacementPlace } from "./humanColliderPlacementPlace";
import { AutoMovieEnginePhysics } from "@automovie/engine";

/*
 * Where a segment comes nearest a posed body: the signed distance and the
 * bone of `distanceToSegment`, with the point of that bone's colliders
 * nearest the segment and their outward normal there, read by the engine's
 * one proximity owner (`physicalShapeNearest`). A flight's contact reads
 * where it struck and which way the surface faced.
 * Parameter body: The body.
 * Returns: The stage of its posed bones, world frame, giving the reader of the
 * distance, the bone, the surface point and its outward normal from the
 * segment's ends, world metres.
 * When the reduction remains positive Infinity, including an
 * empty observed profile.
 */
export function prepareHumanCollidersNearest(
  body: IAutoMovieMotionHumanBody,
): (
  bones: IAutoMovieResolvedBones,
) => (
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
) => IAutoMovieMotionHumanColliders.INearestResult {
  // Each shape's nearest-point reader is prepared once with its segment.
  const place: ReturnType<typeof prepareHumanColliderPlacementPlace<INearer[]>> =
    prepareHumanColliderPlacementPlace(
      body.colliders.segments,
      (segment: IAutoMovieMotionHumanColliders.ISegment): INearer[] =>
        segment.shapes.map(
          (shape: IAutoMovieMotionHumanColliders.ISegment["shapes"][number]) =>
            AutoMovieEnginePhysics.preparePhysicalShapeNearest(shape),
        ),
    );
  return (bones: IAutoMovieResolvedBones) => {
    const placements: readonly IHumanColliderPlacementPlaced<INearer[]>[] =
      place(bones);
    const distance: ReturnType<typeof prepareHumanPlacedColliderDistance> =
      prepareHumanPlacedColliderDistance(placements);
    return (
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
    ): IAutoMovieMotionHumanColliders.INearestResult => {
      const found: IAutoMovieMotionHumanColliders.IDistance = distance(
        a,
        b,
        undefined,
        0,
      );
      let best: IAutoMoviePhysicalShapeNearest.IResult | undefined;
      for (const { bone, pose, prepared } of placements) {
        if (bone !== found.bone) continue;
        for (const nearer of prepared) {
          const near: IAutoMoviePhysicalShapeNearest.IResult = nearer(pose, a, b);
          if (best === undefined || near.distance < best.distance) best = near;
        }
      }
      return {
        distance: found.distance,
        bone: found.bone,
        point: best!.point,
        normal: best!.normal,
      };
    };
  };
}

/*
 * A shape's nearest-point reader, prepared with its segment.
 */
type INearer = ReturnType<
  typeof AutoMovieEnginePhysics.preparePhysicalShapeNearest
>;
