import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { HumanDigitReach } from "./HumanDigitReach";
import { HumanColliderPlacement } from "./HumanColliderPlacement";

/*
 * Whether either hand's finite posed phalanges penetrate a body collider.
 * Uses the same signed depth as `HumanDigitReach.depthAt`, with a strict zero
 * boundary. A positive witness decides the caller's predicate immediately.
 * Parameter body: The rig that owns both digit chains and their radii.
 * Parameter bones: Finite posed joint frames of that same body.
 * Parameter placed: Its collision shapes in the same frame, placed once when
 * omitted.
 * Returns: True if any phalanx penetrates a nearby collider from outside its
 * own hand and forearm. Tangency has zero depth.
 */
export function testHumanDigitPenetration(
  body: IAutoMovieMotionHumanBody,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  placed: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
    HumanColliderPlacement(body, bones),
): boolean {
  return (
    HumanDigitReach.depthAt(body, bones, placed, "left", 0) > 0 ||
    HumanDigitReach.depthAt(body, bones, placed, "right", 0) > 0
  );
}
