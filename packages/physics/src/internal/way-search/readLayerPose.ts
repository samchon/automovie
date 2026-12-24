import type { IWaySearch } from "./IWaySearch";
import type { IWaySite } from "./IWaySite";
import { missAt } from "./missAt";
import { placeSitePoints } from "./placeSitePoints";
import { placeWay } from "./placeWay";
import { readSiteShift } from "./readSiteShift";
import { shiftPoint } from "./shiftPoint";

/**
 * Find the pose of least cost with given lengths of the departures of a site.
 *
 * @param stray Metres by which it may miss each of them.
 * @returns `null` when no pose has them, or the one that has them misses what is asked.
 */
export function readLayerPose(
  search: IWaySearch,
  site: IWaySite,
  wanted: readonly number[],
  stray: number,
  from: Float64Array,
): Float64Array | null {
  const pose: Float64Array | null = wanted.every((length) => length === 0)
    ? new Float64Array(from.length)
    : shiftPoint(search, site, wanted, from);
  if (pose === null || !placeWay(search, site.share, pose)) return null;
  const reached: readonly number[] = [
    ...readSiteShift(site, placeSitePoints(search, site)),
    ...(site.free === null ? [] : [site.free.reduce((sum, value, k) => sum + value * pose[k]!, 0)]),
  ];
  if (reached.some((length, way) => Math.abs(length - wanted[way]!) > stray))
    return null;
  return missAt(search, site.share) === null ? pose : null;
}
