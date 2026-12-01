import type { IAutoMovieMotionHumanBody, AutoMovieHumanoidBone, IAutoMovieResolvedBone, IAutoMovieVector3, IAutoMovieMotionHumanColliders, IAutoMoviePhysicalShapeNearest } from "@automovie/interface";
import { HumanColliderPlacement } from "./HumanColliderPlacement";
import { HumanColliderDistance } from "./HumanColliderDistance";
import { AutoMovieEnginePhysics } from "@automovie/engine";

/*
 * Where a segment comes nearest a posed body: the signed distance and the
 * bone of `distanceToSegment`, with the point of that bone's colliders
 * nearest the segment and their outward normal there, read by the engine's
 * one proximity owner (`physicalShapeNearest`). A flight's contact reads
 * where it struck and which way the surface faced.
 * Parameter body: The body.
 * Parameter bones: Its posed bones, world frame.
 * Parameter a: One end, world metres.
 * Parameter b: The other end, world metres.
 * Returns: The distance, the bone, the surface point and its outward normal.
 * When the reduction remains positive Infinity, including an
 * empty observed profile.
 */
export function humanCollidersNearest(
  body: IAutoMovieMotionHumanBody,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): IAutoMovieMotionHumanColliders.INearestResult {
  const placements: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
    HumanColliderPlacement(body, bones);
  const found: IAutoMovieMotionHumanColliders.IDistance =
    HumanColliderDistance(placements, a, b, undefined, 0);
  let best: IAutoMoviePhysicalShapeNearest.IResult | undefined;
  for (const { bone, pose, shapes } of placements) {
    if (bone !== found.bone) continue;
    for (const shape of shapes) {
      const near: IAutoMoviePhysicalShapeNearest.IResult =
        AutoMovieEnginePhysics.physicalShapeNearest(pose, shape, a, b);
      if (best === undefined || near.distance < best.distance) best = near;
    }
  }
  return {
    distance: found.distance,
    bone: found.bone,
    point: best!.point,
    normal: best!.normal,
  };
}
