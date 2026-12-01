import type { IAutoMovieMotionHumanBody, AutoMovieHumanoidBone, IAutoMovieResolvedBone, IAutoMovieVector3, IAutoMovieMotionHumanColliders } from "@automovie/interface";
import { humanCollidersDistanceToSegment } from "./humanCollidersDistanceToSegment";

/*
 * The signed distance from a point to a posed body.
 * Parameter body: The body.
 * Parameter bones: Its posed bones, world frame.
 * Parameter point: The point, world metres.
 * Returns: The distance to the nearest collider and its bone.
 * When the reduction remains positive Infinity, including an
 * empty observed profile.
 */
export function humanCollidersDistance(
  body: IAutoMovieMotionHumanBody,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  point: IAutoMovieVector3,
): IAutoMovieMotionHumanColliders.IDistance {
  return humanCollidersDistanceToSegment(body, bones, point, point);
}
