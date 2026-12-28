import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IOpenWay } from "./IOpenWay";
import type { IRegionReach } from "./IRegionReach";
import type { IRegionSide } from "./IRegionSide";
import { SUPPORT_RESOLUTION } from "./SUPPORT_RESOLUTION";
import { outlineRegion } from "./outlineRegion";

/**
 * Bound the hull of places that is extended along open directions.
 *
 * @param places Places of a level region.
 * @param open Level unit directions in which the region has no end.
 * @param near Distance under which two places are one, metres.
 * @param lean Angle, radians, by which a side leans in from a curved rim.
 * @returns Sides counter-clockwise. A single place has four, and a thin region
 *   also ends at its ends. Without a place the offsets are minus infinity.
 */
export function boundRegion(
  places: readonly IRegionReach[],
  open: readonly IOpenWay[],
  near: number,
  lean: number,
  out: IRegionSide[] = [],
): IRegionSide[] {
  const sides: IRegionSide[] = out;
  sides.length = 0;

  function add(x: number, z: number, way?: IOpenWay): void {
    sides.push({
      x,
      z,
      way,
      offset: places.reduce(
        (most, place) => Math.max(most, x * place.x + z * place.z),
        -Infinity,
      ),
    });
  }
  /** Whether every open direction leaves a side by at least a share. */
  function leaves(x: number, z: number, share: number): boolean {
    return open.every((way) => x * way.x + z * way.z <= -share);
  }

  // A side that has no end runs along an open direction, or leans in from a curved one.
  for (const way of open)
    for (const sign of [1, -1]) {
      const x: number = -sign * way.z;
      const z: number = sign * way.x;
      if (!leaves(x, z, -SUPPORT_RESOLUTION)) continue;
      // The angle of the opening leaves room for the sides at its two rims.
      const angle: number = open.reduce(
        (most, other) =>
          Math.max(
            most,
            AutoMovieGeometryMath.atan2(
              Math.max(0, -(x * other.x + z * other.z)),
              way.x * other.x + way.z * other.z,
            ),
          ),
        0,
      );
      const inward: number = way.curved
        ? Math.min(lean, (Math.PI - angle) / 2)
        : 0;
      const sideX: number = AutoMovieGeometryMath.cos(inward) * x -
        AutoMovieGeometryMath.sin(inward) * way.x;
      const sideZ: number = AutoMovieGeometryMath.cos(inward) * z -
        AutoMovieGeometryMath.sin(inward) * way.z;
      const same: boolean = sides.some((side) =>
        sideX * side.x + sideZ * side.z > 0 &&
        Math.abs(sideX * side.z - sideZ * side.x) <= SUPPORT_RESOLUTION);
      if (!same) add(sideX, sideZ, way);
    }

  /** Whether no open direction, nor the curve towards one, passes a side. */
  function bounds(x: number, z: number): boolean {
    return open.every((way) =>
      x * way.x + z * way.z <= -(way.curved ? AutoMovieGeometryMath.sin(lean) : SUPPORT_RESOLUTION));
  }
  const outline: readonly IRegionReach[] = outlineRegion(places, near);
  if (outline.length > 1)
    for (const [i, from] of outline.entries()) {
      const to: IRegionReach = outline[(i + 1) % outline.length]!;
      const length: number = AutoMovieGeometryMath.hypot(
        to.x - from.x,
        to.z - from.z,
      );
      const x: number = (to.z - from.z) / length;
      const z: number = (from.x - to.x) / length;
      if (bounds(x, z))
        sides.push({ x, z, offset: Math.max(x * from.x + z * from.z, x * to.x + z * to.z) });
    }
  if (!sides.length && !open.length) {
    for (const [x, z] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) add(x, z);
    return sides;
  }

  if (open.length === 0 && sides.length > 1) {
    // `outlineRegion` emits vertices counter-clockwise, so edge normals are already cyclically ordered.
    let first: number = 0;
    for (let i: number = 1; i < sides.length; ++i)
      if (compareDirection(sides[i]!, sides[first]!) < 0) first = i;
    if (first > 0) {
      const head: IRegionSide[] = sides.splice(0, first);
      for (let i: number = 0; i < head.length; ++i) sides.push(head[i]!);
    }
  } else if (sides.length > 1) {
    sides.sort(compareDirection);
  }
  // Where two sides turn back on each other, the region ends between them unless
  // it is open. Sides that lean in from the two rims of one direction meet at last.
  const back: number = open.some(({ curved }) => curved)
    ? 2 * lean
    : SUPPORT_RESOLUTION;
  const around: readonly IRegionSide[] = [...sides];
  const beforeCount: number = sides.length;
  for (const [i, side] of around.entries()) {
    const next: IRegionSide = around[(i + 1) % around.length]!;
    if (side.x * next.z - side.z * next.x > back) continue;
    if (
      side.x * next.x + side.z * next.z < 0 &&
      leaves(-side.z, side.x, SUPPORT_RESOLUTION)
    )
      add(-side.z, side.x);
  }
  if (sides.length > beforeCount) sides.sort(compareDirection);
  return sides;
}

/** Counter-clockwise order matching `atan2(z, x)` on `(-π, π]` without trigonometry. */
function compareDirection(a: IRegionSide, b: IRegionSide): number {
  const halfA: number = a.z < 0 ? 0 : a.z === 0 && a.x < 0 ? 2 : 1;
  const halfB: number = b.z < 0 ? 0 : b.z === 0 && b.x < 0 ? 2 : 1;
  if (halfA !== halfB) return halfA - halfB;
  const cross: number = b.x * a.z - b.z * a.x;
  return cross !== 0 ? cross : 0;
}
