import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPlanarGeometry,
} from "@automovie/geometry";
import type { IAutoMovieEnvironmentPlanPoint } from "@automovie/interface";

import type { IClearanceGround } from "./IClearanceGround";

/**
 * Read how far a world point is out of a flat ground, negative within it.
 *
 * The ground is solid below its face and ends at walls that fall straight down from
 * its boundary and from the rims of its holes. So the nearest place is the foot of the
 * point on the face, if the ground is there, or a place on a wall.
 *
 * @param out Receives the distance, the nearest place and the unit direction in which
 *   the point comes nearer to the ground.
 */
export function readGroundSpot(
  { solid, height, slopeX, slopeZ }: IClearanceGround,
  x: number,
  y: number,
  z: number,
  out: Float64Array,
): number {
  const { boundary, holes } = solid.ground;
  const length: number = AutoMovieGeometryMath.hypot(slopeX, 1, slopeZ);
  const up: readonly [number, number, number] = [
    -slopeX / length,
    1 / length,
    -slopeZ / length,
  ];
  const offset: number = (y - face(x, z)) / length;
  const inside: boolean = offset < 0 && holds(x, z);
  const sign: number = inside ? -1 : 1;
  let least: number = Infinity;
  const footX: number = x -
    offset * up[0], footY: number = y -
    offset * up[1], footZ: number = z -
    offset * up[2];
  if (holds(footX, footZ)) {
    least = Math.abs(offset);
    // Down into the ground, whether the point stands above its face or below it.
    out.set([sign * least, footX, footY, footZ, -up[0], -up[1], -up[2]]);
  }
  for (const ring of [boundary, ...holes])
    for (const [corner, from] of ring.entries()) {
      const to: IAutoMovieEnvironmentPlanPoint = ring[(corner +
        1) %
        ring.length]!;
      const ex: number = to.x - from.x, ez: number = to.z - from.z;
      const flat: number = ex * ex + ez * ez;
      if (flat === 0) continue;
      let share: number = Math.max(
        0,
        Math.min(1, ((x - from.x) * ex + (z - from.z) * ez) / flat),
      );
      let wallY: number = y;
      if (y > face(from.x + share * ex, from.z + share * ez)) {
        // Above the wall its upper edge is nearest.
        const rise: number = slopeX * ex + slopeZ * ez;
        const start: number = face(from.x, from.z);
        share =
          Math.max(0, Math.min(1, ((x - from.x) * ex + (z - from.z) * ez + (y - start) * rise) / (flat + rise * rise)));
        wallY = start + share * rise;
      }
      const wallX: number = from.x +
        share * ex, wallZ: number = from.z +
        share * ez;
      const distance: number = AutoMovieGeometryMath.hypot(wallX - x, wallY - y, wallZ - z);
      if (distance >= least) continue;
      least = distance;
      out.set([sign * distance, wallX, wallY, wallZ]);
      if (distance > 0)
        out.set([(sign * (wallX - x)) / distance, (sign * (wallY - y)) / distance, (sign * (wallZ - z)) / distance], 4);
      else out.set([-up[0], -up[1], -up[2]], 4);
    }
  return out[0]!;

  function face(px: number, pz: number): number {
    return height + slopeX * px + slopeZ * pz;
  }
  function holds(px: number, pz: number): boolean {
    return place(boundary) >= 0 && !holes.some((hole) => place(hole) > 0);
    function place(ring: readonly IAutoMovieEnvironmentPlanPoint[]): number {
      return AutoMovieGeometryPlanarGeometry.placeInRing(
        { x: px, y: pz },
        ring.map((point) => ({ x: point.x, y: point.z })),
      );
    }
  }
}
