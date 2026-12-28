import type { IClearanceConvex } from "./IClearanceConvex";
import type { IClearanceReadout } from "./IClearanceReadout";
import type { IClearanceSurface } from "./IClearanceSurface";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { carryPoint } from "./carryPoint";
import { nearestSurfacePoint } from "./nearestSurfacePoint";
import { placePoint } from "./placePoint";
import { turnDirection } from "./turnDirection";
import { writeWitness } from "./writeWitness";

/**
 * Read the distance of a ball A from a surface B, or with `inside` what is left from A to that surface
 * around it.
 *
 * It is that of the middle less the radius, on either side of the surface. So one search for the nearest
 * triangle and one look at the side tell it exactly, however deep the ball lies.
 *
 * @param a A solid of one corner and a radius.
 * @returns Whether they are nearer than `within`. Only then is the reading whole.
 */
export function readBallDistanceToSurface(
  type: "apart" | "inside",
  a: IClearanceConvex,
  atA: number,
  b: IClearanceSurface,
  atB: number,
  places: Float64Array,
  within: number,
  { point, spot, way, weights, surfaceStack }: IClearanceWorkspace,
  out: IClearanceReadout,
): boolean {
  const { vertices, radius } = a.corners;
  carryPoint(places, atA, vertices, 0, atB, point);
  const [x, y, z]: readonly [number, number, number] = [
    point[0]!,
    point[1]!,
    point[2]!,
  ];
  let length: number = nearestSurfacePoint(
    b.tree,
    x,
    y,
    z,
    weights,
    spot,
    Math.max(0, within + radius),
    -Infinity,
    surfaceStack,
  );
  /** Whether the middle lies on the side of the surface on which it may not be. */
  const wrong: boolean =
    b.closed && b.holds(b.tree, x, y, z, surfaceStack) === (type === "apart");
  if (length === Infinity) {
    if (!wrong) return false;
    length = nearestSurfacePoint(b.tree, x, y, z, weights, spot, Infinity, -Infinity, surfaceStack);
  }
  // Toward the surface, or from it where the ball has to leave through it.
  const sign: 1 | -1 = wrong ? -1 : 1;
  if (length > 0)
    turnDirection(
      places,
      atB,
      1,
      (sign * (spot[0]! - x)) / length,
      (sign * (spot[1]! - y)) / length,
      (sign * (spot[2]! - z)) / length,
      way,
    );
  else {
    // On the surface itself the normal of the triangle tells the way.
    const side: 1 | -1 = type === "inside" ? 1 : -1;
    turnDirection(
      places,
      atB,
      1,
      side * spot[3]!,
      side * spot[4]!,
      side * spot[5]!,
      way,
    );
  }
  const distance: number = sign * length - radius;
  out.near = distance;
  out.far = distance + a.spread;
  placePoint(places, atA, vertices, 0, point);
  writeWitness(point, way, radius, distance, out);
  return distance < within;
}
