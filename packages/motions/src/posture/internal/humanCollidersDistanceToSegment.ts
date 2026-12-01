import type { IAutoMovieMotionHumanBody, AutoMovieHumanoidBone, IAutoMovieResolvedBone, IAutoMovieVector3, IAutoMovieMotionHumanColliders } from "@automovie/interface";
import { HumanColliderDistance } from "./HumanColliderDistance";
import { HumanColliderPlacement } from "./HumanColliderPlacement";

/*
 * The signed distance from a segment to a posed body: the least over the
 * segment's points of their signed distance to the body's colliders. A
 * zero-length segment is a point. Given a taper, the segment is widened by a
 * radius running linearly from its end at `a` to its end at `b` (a tapered
 * capsule weapon), and the distance is less that radius at each point.
 * Parameter body: The body.
 * Parameter bones: Its posed bones, world frame.
 * Parameter a: One end, world metres.
 * Parameter b: The other end, world metres.
 * Parameter taper: The radii at `a` and at `b`, metres; absent for the bare
 * segment.
 * Returns: The distance to the nearest collider and its bone.
 * When the reduction remains positive Infinity, including an
 * empty observed profile.
 */
export function humanCollidersDistanceToSegment(
  body: IAutoMovieMotionHumanBody,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  taper?: readonly [number, number],
): IAutoMovieMotionHumanColliders.IDistance {
  const widest: number =
    taper === undefined ? 0 : Math.max(taper[0], taper[1]);
  return HumanColliderDistance(HumanColliderPlacement(body, bones), a, b, taper, widest);
}
