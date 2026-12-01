import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareReadHumanDigitDepth } from "./readHumanDigitDepth";
import { HumanColliderPlacement } from "./HumanColliderPlacement";

/*
 * Whether either hand's finite posed phalanges penetrate a body collider.
 * Uses the same signed depth as `readHumanDigitDepth`, with a strict zero
 * boundary. A positive witness decides the caller's predicate immediately.
 * Parameter body: The rig that owns both digit chains and their radii.
 * Parameter segments: Its segments in the order each placement of them has; every
 * segment of the body when omitted.
 * Returns: The reader of whether any phalanx penetrates a nearby collider from
 * outside its own hand and forearm, from finite posed joint frames of that same
 * body and its collision shapes in the same frame, placed once when omitted.
 * Tangency has zero depth.
 */
export function prepareTestHumanDigitPenetration(
  body: IAutoMovieMotionHumanBody,
  segments: readonly Pick<
    IAutoMovieMotionHumanColliders.ISegment,
    "bone" | "shapes"
  >[] = body.colliders.segments.filter(
    ({ bone }): boolean =>
      body.bones[AutoMovieEngineBoneIndex[bone as AutoMovieHumanoidBone]] !==
      undefined,
  ),
): (
  bones: IAutoMovieResolvedBones,
  placed?: readonly IAutoMovieMotionHumanColliders.IPlaced[],
) => boolean {
  const left = prepareReadHumanDigitDepth(body, "left", segments);
  const right = prepareReadHumanDigitDepth(body, "right", segments);
  return (
    bones: IAutoMovieResolvedBones,
    placed: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
      HumanColliderPlacement(body, bones),
  ): boolean => left(bones, placed, 0) > 0 || right(bones, placed, 0) > 0;
}
