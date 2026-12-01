import type { IAutoMovieMotionHumanBody, AutoMovieHumanoidBone, IAutoMovieResolvedBone } from "@automovie/interface";
import { lowestHumanColliders } from "./HumanColliderPlacement";

/*
 * The lowest world height any of a posed body's colliders reaches, metres:
 * the least over the placed shapes of their exact world axis bounds
 * (`physicalShapeBounds`). This is what a body lying or falling rests on, and
 * it is synchronous, unlike the engine's physics geometry, which needs the
 * physics runtime initialised.
 * Parameter body: The body.
 * Parameter bones: Its posed bones, world frame.
 * Returns: The least world Y of every collider, metres.
 * When the reduction remains positive Infinity, including an
 * empty observed profile.
 */
export function humanCollidersLowest(
  body: IAutoMovieMotionHumanBody,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
): number {
  const low: number = lowestHumanColliders(body, bones);
  if (low === Infinity)
    throw new Error("A body without colliders has no lowest point");
  return low;
}
