import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IClearanceReadout } from "./IClearanceReadout";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { placePoint } from "./placePoint";

/**
 * Read how far the balls around two links are apart. The solids are never nearer.
 *
 * With `inside` it is negative infinity, because a ball around a wall says nothing of
 * the wall. So it is for a ground, which has no end below.
 *
 * @param balls Centre and radius of each ball, in the frame of its link.
 * @param a Number of the ball around A.
 * @param atA First number of the link of A in `places`.
 * @param out Receives the distance, both points and the direction between the balls.
 */
export function readBallDistance(
  type: "apart" | "inside",
  balls: Float64Array,
  a: number,
  b: number,
  places: Float64Array,
  atA: number,
  atB: number,
  { point: from, way: to }: Pick<IClearanceWorkspace, "point" | "way">,
  out: IClearanceReadout,
): number {
  const { normal, pointA, pointB } = out;
  const radiusA: number = balls[4 * a +
    3]!, radiusB: number = balls[4 * b +
    3]!;
  if (type === "inside" || radiusA === Infinity || radiusB === Infinity) {
    out.near = -Infinity;
    out.distance = -Infinity;
    pointA.x = 0;
    pointA.y = 0;
    pointA.z = 0;
    pointB.x = 0;
    pointB.y = 0;
    pointB.z = 0;
    normal.x = 0;
    normal.y = 1;
    normal.z = 0;
    return out.near;
  }
  placePoint(places, atA, balls, 4 * a, from);
  placePoint(places, atB, balls, 4 * b, to);
  const x: number = to[0]! -
    from[0]!, y: number = to[1]! -
    from[1]!, z: number = to[2]! -
    from[2]!;
  const between: number = AutoMovieGeometryMath.hypot(x, y, z);
  out.near = between - radiusA - radiusB;
  out.distance = out.near;
  if (between === 0) {
    pointA.x = from[0]!;
    pointA.y = from[1]!;
    pointA.z = from[2]!;
    pointB.x = to[0]!;
    pointB.y = to[1]!;
    pointB.z = to[2]!;
    normal.x = 0;
    normal.y = 1;
    normal.z = 0;
    return out.near;
  }
  normal.x = x / between;
  normal.y = y / between;
  normal.z = z / between;
  pointA.x = from[0]! + radiusA * normal.x;
  pointA.y = from[1]! + radiusA * normal.y;
  pointA.z = from[2]! + radiusA * normal.z;
  pointB.x = to[0]! - radiusB * normal.x;
  pointB.y = to[1]! - radiusB * normal.y;
  pointB.z = to[2]! - radiusB * normal.z;
  return out.near;
}
