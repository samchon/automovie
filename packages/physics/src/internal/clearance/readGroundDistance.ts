import type { IClearanceCorners } from "./IClearanceCorners";
import type { IClearanceGround } from "./IClearanceGround";
import type { IClearanceReadout } from "./IClearanceReadout";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { heightOverGround } from "./heightOverGround";
import { placePoint } from "./placePoint";
import { readGroundSpot } from "./readGroundSpot";
import { writeWitness } from "./writeWitness";

/**
 * Read the distance of a solid A from a flat ground.
 *
 * It is the least over all points of the hull of its corners, less its radius. The
 * corners give one that is there. No point is nearer than the lowest corner is to the
 * whole plane, and none nearer than the ball around the solid allows. Where the ground
 * lies below the lowest corner these are equal, so no other corner is read against the
 * rims. They differ only at a rim that passes under the solid.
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
  const ballHeight: number =
    heightOverGround(ground, point[0]!, point[1]!, point[2]!) - reach;
  if (ballHeight >= within) {
    out.near = ballHeight;
    return false;
  }
  let low: number = Infinity;
  let lowest: number = 0;
  for (let at: number = 0; at < 3 * count; at += 3) {
    placePoint(places, atA, vertices, at, point);
    const height: number = heightOverGround(
      ground,
      point[0]!,
      point[1]!,
      point[2]!,
    );
    if (height >= low) continue;
    low = height;
    lowest = at;
  }
  const plane: number = low - radius;
  if (plane >= within) {
    out.near = plane;
    return false;
  }
  placePoint(places, atA, vertices, lowest, point);
  out.far = Infinity;
  if (readGroundSpot(ground, point[0]!, point[1]!, point[2]!, spot) === low) {
    take(plane);
    out.near = plane;
    return true;
  }
  placePoint(places, atA, centre, 0, point);
  const ball: number = readGroundSpot(ground, point[0]!, point[1]!, point[2]!, spot) -
    reach;
  if (ball >= within) {
    out.near = Math.max(plane, ball);
    return false;
  }
  for (let at: number = 0; at < 3 * count; at += 3) {
    placePoint(places, atA, vertices, at, point);
    const distance: number = readGroundSpot(ground, point[0]!, point[1]!, point[2]!, spot) -
      radius;
    if (distance + spread < out.far) take(distance);
  }
  out.near =
    count === 1 ? out.far - spread : Math.min(out.far, Math.max(plane, ball));
  return out.near < within;

  /** Take the corner and the spot that were read last as the nearest ones. */
  function take(distance: number): void {
    out.far = distance + spread;
    way[0] = spot[4]!;
    way[1] = spot[5]!;
    way[2] = spot[6]!;
    writeWitness(point, way, radius, distance, out);
  }
}
