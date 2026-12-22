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
 * @returns Sides counter-clockwise. A single place has four, and a thin region
 *   also ends at its ends. Without a place the offsets are minus infinity.
 */
export function boundRegion(
  places: readonly IRegionReach[],
  open: readonly IRegionReach[],
  near: number,
): IRegionSide[] {
  const sides: IRegionSide[] = [];

  function add(x: number, z: number): void {
    sides.push({
      x, z, offset: places.reduce((most, place) => Math.max(most, x * place.x + z * place.z), -Infinity),
    });
  }
  /** Whether every open direction leaves a side by at least a share. */
  function leaves(x: number, z: number, share: number): boolean {
    return open.every((way) => x * way.x + z * way.z <= -share);
  }

  // A side that has no end runs along an open direction.
  for (const way of open)
    for (const sign of [1, -1]) {
      const x: number = -sign * way.z;
      const z: number = sign * way.x;
      const same: boolean = sides.some((side) =>
        x * side.x + z * side.z > 0 && Math.abs(x * side.z - z * side.x) <= SUPPORT_RESOLUTION);
      if (!same && leaves(x, z, -SUPPORT_RESOLUTION)) add(x, z);
    }

  const outline: readonly IRegionReach[] = outlineRegion(places, near);
  if (outline.length > 1)
    for (const [i, from] of outline.entries()) {
      const to: IRegionReach = outline[(i + 1) % outline.length]!;
      const length: number = Math.hypot(to.x - from.x, to.z - from.z);
      const x: number = (to.z - from.z) / length;
      const z: number = (from.x - to.x) / length;
      if (leaves(x, z, SUPPORT_RESOLUTION))
        sides.push({ x, z, offset: Math.max(x * from.x + z * from.z, x * to.x + z * to.z) });
    }
  if (!sides.length && !open.length) {
    for (const [x, z] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) add(x, z);
    return sides;
  }

  sides.sort((a, b) => Math.atan2(a.z, a.x) - Math.atan2(b.z, b.x));
  // Where two sides turn back on each other, the region ends between them unless it is open.
  const around: readonly IRegionSide[] = [...sides];
  for (const [i, side] of around.entries()) {
    const next: IRegionSide = around[(i + 1) % around.length]!;
    if (side.x * next.z - side.z * next.x > SUPPORT_RESOLUTION) continue;
    if (side.x * next.x + side.z * next.z < 0 && leaves(-side.z, side.x, SUPPORT_RESOLUTION))
      add(-side.z, side.x);
  }
  return sides.sort((a, b) => Math.atan2(a.z, a.x) - Math.atan2(b.z, b.x));
}
