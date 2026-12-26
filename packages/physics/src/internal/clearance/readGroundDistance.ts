import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IClearanceCorners } from "./IClearanceCorners";
import type { IClearanceGround } from "./IClearanceGround";
import type { IClearanceReadout } from "./IClearanceReadout";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { placePoint } from "./placePoint";
import { readGroundSpot } from "./readGroundSpot";
import { writeWitness } from "./writeWitness";

/**
 * Read the distance of a solid A from a flat ground.
 *
 * It is the least over all points of the hull of its corners, less its radius. The
 * corners give one that is there. No point is nearer than the lowest corner is to the
 * whole plane, and none nearer than the ball around the solid allows. Where the ground
 * lies below the lowest corner these are equal. They differ only at a rim that passes
 * under the solid.
 *
 * @param spread Metres by which the corners stand out of A at most.
 * @returns Whether they are nearer than `within`.
 */
export function readGroundDistance(
  corners: IClearanceCorners,
  spread: number,
  atA: number,
  ground: IClearanceGround,
  places: Float64Array,
  within: number,
  { point, spot, way }: IClearanceWorkspace,
  out: IClearanceReadout,
): boolean {
  const { count, vertices, radius, reach, centre } = corners;
  placePoint(places, atA, centre, 0, point);
  const ball: number = readGroundSpot(ground, point[0]!, point[1]!, point[2]!, spot) -
    reach;
  if (ball >= within) return false;
  const steep: number = AutoMovieGeometryMath.hypot(ground.slopeX, 1, ground.slopeZ);
  let plane: number = Infinity;
  out.far = Infinity;
  for (let at: number = 0; at < 3 * count; at += 3) {
    placePoint(places, atA, vertices, at, point);
    plane =
      Math.min(plane, (point[1]! - ground.height - ground.slopeX * point[0]! - ground.slopeZ * point[2]!) / steep - radius);
    const distance: number = readGroundSpot(ground, point[0]!, point[1]!, point[2]!, spot) -
      radius;
    if (distance + spread >= out.far) continue;
    out.far = distance + spread;
    way.set(spot.subarray(4, 7));
    writeWitness(point, way, radius, distance, out);
  }
  out.near =
    count === 1 ? out.far - spread : Math.min(out.far, Math.max(plane, ball));
  return out.near < within;
}
