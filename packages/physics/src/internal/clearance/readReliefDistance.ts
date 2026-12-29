import type { IClearanceConvex } from "./IClearanceConvex";
import type { IClearanceReadout } from "./IClearanceReadout";
import type { IClearanceSurface } from "./IClearanceSurface";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { placePoint } from "./placePoint";
import { readSurfaceDistance } from "./readSurfaceDistance";
import { sinkGroundFloor } from "./sinkGroundFloor";

/**
 * Read the distance of a solid A from a ground of triangles.
 *
 * The ground stands in the world wherever its link is said to be. Its triangles may be
 * off by their spread, which moves the wall of the volume by no more, so the distance is
 * known up to it on both sides.
 *
 * @returns Whether they are nearer than `within`.
 */
export function readReliefDistance(
  a: IClearanceConvex | IClearanceSurface,
  atA: number,
  ground: IClearanceSurface,
  places: Float64Array,
  within: number,
  work: IClearanceWorkspace,
  out: IClearanceReadout,
): boolean {
  const { point } = work;
  const local: Float64Array = new Float64Array(14);
  local.set(places.subarray(atA, atA + 7));
  local[13] = 1;
  placePoint(local, 0, a.corners.centre, 0, point);
  const lowest: number = point[1]! - a.corners.reach;
  let deep: IClearanceSurface = ground;
  if (ground.floor !== null && lowest < ground.floor) {
    const known: IClearanceSurface | undefined = work.sunk.get(ground.tree);
    // The walls go on without end, so any depth below the solid is the same. Twice as deep serves the next readings.
    deep = known !== undefined && known.floor! <= lowest
      ? known
      : sinkGroundFloor(ground, 2 * lowest - ground.floor);
    work.sunk.set(ground.tree, deep);
  }
  if (
    !readSurfaceDistance("apart", a, 0, deep, 7, local, within + ground.spread, work, out)
  ) {
    out.near -= ground.spread;
    return false;
  }
  out.near -= ground.spread;
  out.far += ground.spread;
  return out.near < within;
}
