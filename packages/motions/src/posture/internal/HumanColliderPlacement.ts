import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanBody, IAutoMovieResolvedBone } from "@automovie/interface";
import type { IHumanColliderPlacementPlaced } from "./IHumanColliderPlacementPlaced";
import { humanColliderPlacementPlace } from "./humanColliderPlacementPlace";

/*
 * Place the profile in its original order, skipping absent posed bones.
 * Parameter body: Canonical body with unchanged rest/profile metadata.
 * Parameter bones: Current resolved bones, unchanged during this operation.
 * Returns: Fresh current placed frames borrowing the neutral shape records.
 */
export function HumanColliderPlacement(
  body: IAutoMovieMotionHumanBody,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
): IHumanColliderPlacementPlaced[] {
  return humanColliderPlacementPlace(body.colliders.segments, bones);
}
