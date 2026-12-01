import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanBody, IAutoMovieResolvedBone } from "@automovie/interface";
import { humanColliderPlacementMinima } from "./humanColliderPlacementMinima";

/*
 * Exact floor minimum from every current placed shape, world metres.
 */
export function lowestHumanColliders(
  body: IAutoMovieMotionHumanBody,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
): number {
  return humanColliderPlacementMinima(body.colliders.segments, bones)[0]!;
}
