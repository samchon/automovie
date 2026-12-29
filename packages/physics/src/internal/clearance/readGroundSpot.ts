import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPlanarGeometry,
} from "@automovie/geometry";
import type { IAutoMovieVector2 } from "@automovie/interface";

import type { IClearanceGround } from "./IClearanceGround";
import { heightOverGround } from "./heightOverGround";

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
  ground: IClearanceGround,
  x: number,
  y: number,
  z: number,
  out: Float64Array,
  relativeOffset?: number,
): number {
  const { height, rings, slopeX, slopeZ, steep } = ground;
  const upX: number = -slopeX / steep;
  const upY: number = 1 / steep;
  const upZ: number = -slopeZ / steep;
  const offset: number = relativeOffset ?? heightOverGround(ground, x, y, z);
  const inside: boolean = offset < 0 && holds(x, z);
  const sign: number = inside ? -1 : 1;
  let least: number = Infinity;
  const footX: number = x - offset * upX;
  const footY: number = y - offset * upY;
  const footZ: number = z - offset * upZ;
  if (holds(footX, footZ)) {
    least = Math.abs(offset);
    write(footX, footY, footZ);
    // Down into the ground, whether the point stands above its face or below it.
    turnDown();
    // Above or on the ground face, every point of the ground half-space lies at distance >= offset,
    // so the orthogonal foot inside the face is already the exact global nearest point.
    if (offset >= 0) return out[0]!;
  }
  for (const ring of rings)
    for (let corner: number = 0; corner < ring.length; ++corner) {
      const from: IAutoMovieVector2 = ring[corner]!;
      const to: IAutoMovieVector2 = ring[(corner + 1) % ring.length]!;
      const ex: number = to.x - from.x;
      const ez: number = to.y - from.y;
      const flat: number = ex * ex + ez * ez;
      if (flat === 0) continue;
      let share: number = Math.max(
        0,
        Math.min(1, ((x - from.x) * ex + (z - from.y) * ez) / flat),
      );
      let wallY: number = y;
      if (y > face(from.x + share * ex, from.y + share * ez)) {
        // Above the wall its upper edge is nearest.
        const rise: number = slopeX * ex + slopeZ * ez;
        const start: number = face(from.x, from.y);
        share =
          Math.max(0, Math.min(1, ((x - from.x) * ex + (z - from.y) * ez + (y - start) * rise) / (flat + rise * rise)));
        wallY = start + share * rise;
      }
      const wallX: number = from.x + share * ex;
      const wallZ: number = from.y + share * ez;
      const distance: number = AutoMovieGeometryMath.hypot(
        wallX - x,
        wallY - y,
        wallZ - z,
      );
      if (distance >= least) continue;
      least = distance;
      write(wallX, wallY, wallZ);
      if (distance > 0) {
        out[4] = (sign * (wallX - x)) / distance;
        out[5] = (sign * (wallY - y)) / distance;
        out[6] = (sign * (wallZ - z)) / distance;
      } else turnDown();
    }
  return out[0]!;

  function write(placeX: number, placeY: number, placeZ: number): void {
    out[0] = sign * least;
    out[1] = placeX;
    out[2] = placeY;
    out[3] = placeZ;
  }
  function turnDown(): void {
    out[4] = -upX;
    out[5] = -upY;
    out[6] = -upZ;
  }
  function face(px: number, pz: number): number {
    return height + slopeX * px + slopeZ * pz;
  }
  function holds(px: number, pz: number): boolean {
    const point: IAutoMovieVector2 = { x: px, y: pz };
    return rings.every((ring, number) =>
      number === 0
        ? AutoMovieGeometryPlanarGeometry.placeInRing(point, ring) >= 0
        : AutoMovieGeometryPlanarGeometry.placeInRing(point, ring) <= 0,
    );
  }
}
