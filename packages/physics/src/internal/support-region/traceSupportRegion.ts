import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IOpenWay } from "./IOpenWay";
import type { IRegionReach } from "./IRegionReach";
import type { IRegionSide } from "./IRegionSide";
import { SUPPORT_RESOLUTION } from "./SUPPORT_RESOLUTION";
import { boundRegion } from "./boundRegion";

/**
 * Trace the boundary of a convex level region by its farthest places.
 *
 * Follows Bretl and Lall, Testing Static Equilibrium for Legged Robots, IEEE
 * Transactions on Robotics 24(4), 2008: the sides of the places found so far are
 * searched along their own normals, and the region either ends at a side or has a place
 * beyond it, which joins the others. Unlike there the stop is a distance at each side
 * instead of an area, and a direction without an end is an answer instead of a failure.
 *
 * The rim of an opening is straight or curved. Along a curved one no side is
 * finite, because each has farther places that lie beyond it by ever less. There
 * the side leans in by the tolerance over one extent of the contacts, which makes
 * its search end with a proof.
 *
 * @reference [stability-polygon](https://github.com/haudren/stability-polygon): the
 * search along the normals of the sides
 * @param search The farthest place along a level unit direction.
 * @param extent Farthest contact from the mean of all, metres.
 * @param tolerance How far the region may pass a side, metres. Along an opening
 *   it is that far for each extent.
 */
export function traceSupportRegion(
  search: (x: number, z: number) => IRegionReach,
  extent: number,
  tolerance: number,
) {
  const near: number = SUPPORT_RESOLUTION * extent;
  const lean: number = tolerance / extent;
  const places: IRegionReach[] = [];
  let open: IOpenWay[] = [];
  const searched: Map<string, IRegionReach> = new Map();
  /** Converged finite sides already certified within tolerance so later iterations skip them in O(1). */
  const certified: Set<string> = new Set();

  /** Search each direction once. */
  function reach(x: number, z: number): IRegionReach {
    const key: string = `${x},${z}`;
    const before: IRegionReach | undefined = searched.get(key);
    if (before !== undefined) return before;
    const found: IRegionReach = search(x, z);
    searched.set(key, found);
    return found;
  }

  /** Take in an open direction, and tell whether it says anything new. */
  function widen({ x, z }: IRegionReach, way: IOpenWay | undefined): boolean {
    const beside: boolean = way !== undefined && way.x * x + way.z * z > 0 &&
      Math.abs(cross(way, { x, z })) <= lean;
    const known: IOpenWay | undefined = open.find((other) =>
      other.x * x + other.z * z > 0 && Math.abs(cross(other, { x, z })) <= SUPPORT_RESOLUTION);
    if (known) {
      if (known !== way || known.curved) return false;
      open =
        open.map((other) => (other === known ? { ...known, curved: true } : other));
      return true;
    }
    open.push({ x, z, curved: beside || way?.curved === true });
    // A direction between two others adds nothing to them.
    for (const middle of [...open])
      if (open.some((from) => cross(from, middle) > 0 && open.some((to) =>
        cross(middle, to) > 0 && cross(from, to) > SUPPORT_RESOLUTION)))
        open = open.filter((other) => other !== middle);
    return true;
  }

  /** Take in what a search found, unless it is known. */
  function take(found: IRegionReach, way?: IOpenWay): boolean {
    if (found.open) return widen(found, way);
    const known: boolean = places.includes(found);
    if (!known) places.push(found);
    return !known;
  }

  for (const [x, z] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const)
    take(reach(x, z));
  // Bound hull-outline vertex simplification by half the side tolerance so no apex above tolerance is dropped;
  // if cumulative splicing still leaves any finite side contradictory, retry once without simplification (0).
  let simplify: number = Math.min(near, tolerance / 2);
  let sides: IRegionSide[] = [];
  for (let settled: boolean = false; !settled; ) {
    settled = true;
    let unresolvedFinite: boolean = false;
    sides = boundRegion(places, open, simplify, lean, sides);
    for (const { x, z, offset, way } of sides) {
      const sideKey: string = way === undefined ? `${x},${z},${offset}` : "";
      if (sideKey !== "" && certified.has(sideKey)) continue;
      const found: IRegionReach = reach(x, z);
      const exceeds: boolean = x * found.x + z * found.z - offset > tolerance;
      if ((found.open || exceeds) && take(found, way)) {
        settled = false;
      } else if (sideKey !== "" && !found.open && !exceeds) {
        certified.add(sideKey);
      } else if (!found.open && exceeds) {
        unresolvedFinite = true;
      }
    }
    if (settled && unresolvedFinite && simplify > 0) {
      simplify = 0;
      certified.clear();
      settled = false;
    }
  }
  // Drop open sides and any finite side still contradicted beyond tolerance so no uncertified side is returned as proven.
  sides = sides.filter(({ x, z, offset }) => {
    const found: IRegionReach = reach(x, z);
    return !found.open && x * found.x + z * found.z - offset <= tolerance;
  });

  // Two sides meet in a corner, and a side without an end touches the region at one place.
  const cornerNear: number = Math.min(near, tolerance / 2);
  const corners: IRegionReach[] = [];
  for (const [i, side] of sides.entries()) {
    const next: IRegionSide = sides[(i + 1) % sides.length]!;
    const meets: boolean = cross(side, next) > SUPPORT_RESOLUTION;
    const x: number = meets ? side.x + next.x : side.x;
    const z: number = meets ? side.z + next.z : side.z;
    const corner: IRegionReach = places.reduce((most, place) =>
      x * place.x + z * place.z > x * most.x + z * most.z ? place : most,
    );
    if (
      corners.every((other) => AutoMovieGeometryMath.hypot(other.x - corner.x, other.z - corner.z) > cornerNear)
    )
      corners.push(corner);
  }
  return {
    sides: sides.map((side) => ({ ...side, proof: reach(side.x, side.z) })),
    corners,
    open,
  };
}

/** Sine of the turn from one level direction to another, seen from above the plane x, z. */
function cross(
  from: Readonly<{ x: number; z: number }>,
  to: Readonly<{ x: number; z: number }>,
): number {
  return from.x * to.z - from.z * to.x;
}
