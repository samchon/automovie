import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import type { IHumanColliderPlacementPlaced } from "./IHumanColliderPlacementPlaced";
import { humanColliderPlacementPlace } from "./humanColliderPlacementPlace";

/*
 * Place the profile in its original order, skipping absent posed bones.
 * Parameter body: Canonical body with unchanged rest/profile metadata.
 * Parameter bones: Current resolved bones, unchanged during this operation.
 * Returns: Fresh current placed frames borrowing the neutral shape records.
 */
export function prepareHumanColliderPlacement(
  body: IAutoMovieMotionHumanBody,
): (bones: IAutoMovieResolvedBones) => IHumanColliderPlacementPlaced[] {
  const { segments }: IAutoMovieMotionHumanBody["colliders"] = body.colliders;
  return (bones: IAutoMovieResolvedBones): IHumanColliderPlacementPlaced[] =>
    humanColliderPlacementPlace(segments, bones);
}
