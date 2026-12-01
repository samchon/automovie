import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanColliders } from "@automovie/interface";
import type { HumanColliderRig } from "./HumanColliderRig";
import { humanColliderPlacementSided } from "./humanColliderPlacementSided";

/*
 * The colliders at rest of a rig, mirrored left from right: what a body
 * carries (IAutoMovieMotionHumanBody.colliders), made once when it is made.
 * Parameter body: The rig, its rest joints and its profile, hulls attached.
 * Returns: The neutral segments and the bones they ride.
 */
export function placeNeutralHumanColliders(
  body: Pick<IAutoMovieMotionHumanBody, HumanColliderRig>,
): IAutoMovieMotionHumanColliders.INeutral {
  return humanColliderPlacementSided(body);
}
