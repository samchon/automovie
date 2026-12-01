import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanBody } from "@automovie/interface";
import type { HumanColliderRig } from "./HumanColliderRig";
import { humanColliderPlacementSided } from "./humanColliderPlacementSided";

/*
 * Canonical profile-bearing names for scoped FK before collider queries. The
 * returned set is borrowed read-only while this body definition lives.
 */
export function humanColliderBones(
  body: Pick<IAutoMovieMotionHumanBody, HumanColliderRig>,
): ReadonlySet<AutoMovieHumanoidBone> {
  return humanColliderPlacementSided(body).bones;
}
