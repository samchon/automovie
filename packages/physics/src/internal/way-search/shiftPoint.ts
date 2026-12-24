import { AutoMovieGeometryDenseLinearAlgebraOperations } from "@automovie/geometry";

import type { IWaySearch } from "./IWaySearch";
import type { IWaySite } from "./IWaySite";
import { placeSitePoints } from "./placeSitePoints";
import { placeWay } from "./placeWay";
import { readLeans } from "./readLeans";
import { readSiteShift } from "./readSiteShift";
import { siteSlopes } from "./siteSlopes";

/**
 * Find the pose of least cost in which the points of a site are shifted against each
 * other by two lengths in its plane, and its free departure has a third length.
 *
 * Each step is the least-squares solution for the motion at the last pose, measured
 * from no departure at all. It is cut to the room of each freedom, and to the length at
 * which one freedom alone would carry the points by the whole extent of the site,
 * because a turn follows its tangent no further.
 *
 * @param wanted Metres of both shifts, then of the free departure where the site has one.
 * @param from Departures from which it starts.
 * @returns `null` when there is no pose on the way to it.
 */
export function shiftPoint(
  search: IWaySearch,
  site: IWaySite,
  wanted: readonly number[],
  from: Float64Array,
): Float64Array | null {
  const { ease } = search;
  const { extent, free, room } = site;
  let departures: Float64Array = from;
  for (let round: number = 0; round < STEPS; ++round) {
    if (!placeWay(search, site.share, departures)) return null;
    const placed: Float64Array = placeSitePoints(search, site);
    const leans: Float64Array = readLeans(
      search,
      site.index,
      site.share,
      departures,
      { x: placed[0]!, y: placed[1]!, z: placed[2]! },
      { x: placed[3]!, y: placed[4]!, z: placed[5]! },
    );
    const slopes: readonly Float64Array[] = siteSlopes(site, leans);
    const shift: readonly number[] = readSiteShift(site, placed);
    // The free departure is even in the freedoms, so nothing of it was reached unevenly.
    const missing: readonly number[] = slopes.map((slope, way) => way < shift.length
      ? wanted[way]! - shift[way]! + slope.reduce((sum, value, k) => sum + value * departures[k]!, 0)
      : wanted[way]!);
    const stiffness: readonly (readonly number[])[] = slopes.map((slope) =>
      slopes.map((other) =>
        slope.reduce((sum, value, k) => sum + value * other[k]! * ease[k]!, 0),
      ),
    );
    const damping: number = DAMPING *
      stiffness.reduce((sum, row, way) => sum + row[way]!, 0);
    if (damping === 0) return null;
    const pulls: readonly number[] | null = AutoMovieGeometryDenseLinearAlgebraOperations.solveDenseSystem(
      stiffness.map((row, way) =>
        row.map((value, other) => way === other ? value + damping : value),
      ),
      missing,
    );
    if (pulls === null) return null;
    const change: Float64Array = ease.map((value, k) => {
      const whole: number = value * pulls.reduce((sum, pull, way) => sum + pull * slopes[way]![k]!, 0);
      return Math.min(Math.max(whole, room[2 * k]!), room[2 * k + 1]!) - departures[k]!;
    });
    // In units of the bound of each freedom.
    const size: number = change.reduce((most, value, k) => {
      const carried: number = Math.max(
        Math.hypot(leans[3 * k]!, leans[3 * k + 1]!, leans[3 * k + 2]!),
        free === null ? 0 : Math.abs(free[k]!),
      );
      return Math.max(most, (Math.abs(value) * carried) / extent);
    }, 0);
    const share: number = size > 1 ? 1 / size : 1;
    departures = departures.map((value, k) => value + share * change[k]!);
    if (size < STILL) break;
  }
  return departures;
}
/** Greatest number of steps to one pose. */
const STEPS: number = 6;
/** Share of a step's bound below which it changes nothing more. */
const STILL: number = 1e-3;

/** Share of the stiffness of all departures that is added to each, so that one that cannot be reached asks for nothing endless. */
const DAMPING: number = 1e-6;
