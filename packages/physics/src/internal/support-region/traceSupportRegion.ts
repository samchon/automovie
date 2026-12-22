import type { IRegionReach } from "./IRegionReach";
import type { IRegionSide } from "./IRegionSide";
import { SUPPORT_RESOLUTION } from "./SUPPORT_RESOLUTION";
import { boundRegion } from "./boundRegion";

/**
 * Trace the boundary of a convex level region by its farthest places.
 *
 * Follows Bretl and Lall, Testing Static Equilibrium for Legged Robots, IEEE
 * Transactions on Robotics 24(4), 2008, as in `StabilityPolygon`
 * (`stability/stability.py`, haudren/stability-polygon@b5e42bbd6e, MIT): the
 * sides of the places found so far are searched along their own normals, and the
 * region either ends at a side or has a place beyond it, which joins the others.
 * Unlike there the stop is a distance at each side instead of an area, and a
 * direction without an end is an answer instead of a failure.
 *
 * @param search The farthest place along a level unit direction.
 * @param extent Farthest contact from the mean of all, metres.
 * @param tolerance How far the region may pass a side, metres.
 */
export function traceSupportRegion(
  search: (x: number, z: number) => IRegionReach,
  extent: number,
  tolerance: number,
) {
  const near: number = SUPPORT_RESOLUTION * extent;
  const places: IRegionReach[] = [];
  const open: IRegionReach[] = [];
  const searched: { readonly x: number; readonly z: number; readonly found: IRegionReach }[] = [];

  /** Search each direction once. */
  function reach(x: number, z: number): IRegionReach {
    const before = searched.find((one) => one.x === x && one.z === z);
    if (before) return before.found;
    const found: IRegionReach = search(x, z);
    searched.push({ x, z, found });
    return found;
  }

  /** Take in what a search found, unless it is known. */
  function take(found: IRegionReach): boolean {
    if (found.open) {
      const known: boolean = open.some((way) =>
        way.x * found.x + way.z * found.z > 0 &&
        Math.abs(way.x * found.z - way.z * found.x) <= SUPPORT_RESOLUTION);
      if (!known) open.push(found);
      return !known;
    }
    const known: boolean = places.includes(found);
    if (!known) places.push(found);
    return !known;
  }

  for (const [x, z] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) take(reach(x, z));
  let sides: IRegionSide[] = [];
  for (let settled: boolean = false; !settled; ) {
    settled = true;
    sides = boundRegion(places, open, near);
    for (const { x, z, offset } of sides) {
      const found: IRegionReach = reach(x, z);
      if ((found.open || x * found.x + z * found.z - offset > tolerance) && take(found))
        settled = false;
    }
  }

  // Two sides meet in a corner, and a side without an end touches the region at one place.
  const corners: IRegionReach[] = [];
  for (const [i, side] of sides.entries()) {
    const next: IRegionSide = sides[(i + 1) % sides.length]!;
    const meets: boolean = side.x * next.z - side.z * next.x > SUPPORT_RESOLUTION;
    const x: number = meets ? side.x + next.x : side.x;
    const z: number = meets ? side.z + next.z : side.z;
    const corner: IRegionReach = places.reduce((most, place) =>
      x * place.x + z * place.z > x * most.x + z * most.z ? place : most);
    if (corners.every((other) => Math.hypot(other.x - corner.x, other.z - corner.z) > near))
      corners.push(corner);
  }
  return {
    sides: sides.map((side) => ({ ...side, proof: reach(side.x, side.z) })),
    corners,
    open,
  };
}
