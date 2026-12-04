import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanColliderPlacementPlaced } from "./IHumanColliderPlacementPlaced";
import { prepareHumanColliderPlacementPlace } from "../../internal/collider-placement/prepareHumanColliderPlacementPlace";

/*
 * Place the profile in its original order, skipping absent posed bones.
 * Parameter body: Canonical body with unchanged rest/profile metadata.
 * Returns: The reader of fresh current placed frames from the current resolved
 * bones, borrowing the neutral shape records.
 */
export function prepareHumanColliderPlacement(
  body: IAutoMovieMotionHumanBody,
): (bones: IAutoMovieResolvedBones) => IHumanColliderPlacementPlaced[] {
  return prepareHumanColliderPlacementPlace(body.colliders.segments);
}
