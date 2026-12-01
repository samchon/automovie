import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareHumanPlacedColliderDistance } from "./HumanColliderDistance";
import { prepareHumanColliderPlacement } from "./HumanColliderPlacement";

/*
 * The signed distance from a segment to a posed body: the least over the
 * segment's points of their signed distance to the body's colliders. A
 * zero-length segment is a point. Given a taper, the segment is widened by a
 * radius running linearly from its end at `a` to its end at `b` (a tapered
 * capsule weapon), and the distance is less that radius at each point.
 * Parameter body: The body.
 * Parameter taper: The radii at the segment's two ends, metres; absent for the
 * bare segment.
 * Returns: The stage of its posed bones, world frame, giving the reader of the
 * distance to the nearest collider and its bone from the segment's ends, world
 * metres.
 * When the reduction remains positive Infinity, including an
 * empty observed profile.
 */
export function prepareHumanCollidersDistanceToSegment(
  body: IAutoMovieMotionHumanBody,
  taper?: readonly [number, number],
): (
  bones: IAutoMovieResolvedBones,
) => (
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
) => IAutoMovieMotionHumanColliders.IDistance {
  const widest: number =
    taper === undefined ? 0 : Math.max(taper[0], taper[1]);
  const place: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(body);
  return (bones: IAutoMovieResolvedBones) => {
    const distance: ReturnType<typeof prepareHumanPlacedColliderDistance> =
      prepareHumanPlacedColliderDistance(place(bones));
    return (
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
    ): IAutoMovieMotionHumanColliders.IDistance =>
      distance(a, b, taper, widest);
  };
}
