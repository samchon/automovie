import { AutoMovieGeometryMath, AutoMovieGeometrySeparationOperations } from "@automovie/geometry";

import type { IClearanceReadout } from "./IClearanceReadout";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { centreDifference } from "./centreDifference";
import { turnDirection } from "./turnDirection";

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
  needPoints: boolean = true,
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
  const lax: number = balls[4 * a]!;
  const lay: number = balls[4 * a + 1]!;
  const laz: number = balls[4 * a + 2]!;
  const lbx: number = balls[4 * b]!;
  const lby: number = balls[4 * b + 1]!;
  const lbz: number = balls[4 * b + 2]!;
  turnDirection(places, atA, 1, lax, lay, laz, from);
  turnDirection(places, atB, 1, lbx, lby, lbz, to);
  const x: number = centreDifference(places[atA]!, places[atB]!, from[0]!, to[0]!);
  const y: number = centreDifference(places[atA + 1]!, places[atB + 1]!, from[1]!, to[1]!);
  const z: number = centreDifference(places[atA + 2]!, places[atB + 2]!, from[2]!, to[2]!);
  const between: number = AutoMovieGeometryMath.hypot(x, y, z);
  out.distance = AutoMovieGeometrySeparationOperations.ballSeparation(between, radiusA, radiusB);
  AutoMovieGeometrySeparationOperations.boundSphereSeparation(
    places, atA, places, atB, balls, 4 * a, balls, 4 * b, radiusA, radiusB, out, between,
  );
  if (between === 0) {
    if (needPoints) {
      pointA.x = places[atA]! + from[0]!;
      pointA.y = places[atA + 1]! + from[1]!;
      pointA.z = places[atA + 2]! + from[2]!;
      pointB.x = places[atB]! + to[0]!;
      pointB.y = places[atB + 1]! + to[1]!;
      pointB.z = places[atB + 2]! + to[2]!;
    }
    normal.x = 0;
    normal.y = 1;
    normal.z = 0;
    return out.near;
  }
  normal.x = x / between;
  normal.y = y / between;
  normal.z = z / between;
  // World points are only for delivery, never for the distance cutoff.
  if (needPoints) {
    pointA.x = places[atA]! + (from[0]! + radiusA * normal.x);
    pointA.y = places[atA + 1]! + (from[1]! + radiusA * normal.y);
    pointA.z = places[atA + 2]! + (from[2]! + radiusA * normal.z);
    pointB.x = places[atB]! + (to[0]! - radiusB * normal.x);
    pointB.y = places[atB + 1]! + (to[1]! - radiusB * normal.y);
    pointB.z = places[atB + 2]! + (to[2]! - radiusB * normal.z);
  }
  return out.near;
}
