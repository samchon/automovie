import type { IWayFound } from "./IWayFound";
import type { IWayLayer } from "./IWayLayer";
import type { IWayPass } from "./IWayPass";
import type { IWaySearch } from "./IWaySearch";
import type { IWaySite } from "./IWaySite";
import { placeSitePoints } from "./placeSitePoints";
import { placeWay } from "./placeWay";
import { readRoom } from "./readRoom";
import { searchLayers } from "./searchLayers";
import { smoothLayers } from "./smoothLayers";

/**
 * Look for a way that a pose to pass at one instant does not show, such as one that first
 * goes back.
 *
 * The departures are those of the site: both shifts of its points and one free departure,
 * each free one after the other.
 *
 * @returns The first way that is found, or `null`.
 */
export function passInLayers(
  search: IWaySearch,
  { site, frees }: IWayPass,
): IWayFound | null {
  const none: Float64Array = new Float64Array(search.ease.length);
  const sites: IWaySite[] = [];
  for (let layer: number = 1; layer <= LAYERS; ++layer) {
    const share: number = layer / (LAYERS + 1);
    if (!placeWay(search, share, none)) return null;
    const placed: Float64Array = placeSitePoints(search, site);
    const between: Float64Array = placed.subarray(3, 6).map(
      (value, axis) => value - placed[axis]!,
    );
    sites.push({ ...site, share, between, room: readRoom(search, share) });
  }
  for (const free of frees.length === 0 ? [null] : frees) {
    const way: readonly IWayLayer[] | null = searchLayers(
      search,
      sites.map((one) => ({ ...one, free })),
    );
    const found: IWayFound | null = way === null
      ? null
      : smoothLayers(search, way);
    if (found !== null) return found;
  }
  return null;
}

/** Layers of time within the interval, at equal steps. */
const LAYERS: number = 24;
