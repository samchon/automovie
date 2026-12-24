import type { IWayFound } from "./IWayFound";
import type { IWayMiss } from "./IWayMiss";
import type { IWaySearch } from "./IWaySearch";
import type { IWaySite } from "./IWaySite";
import { missAt } from "./missAt";
import { placeWay } from "./placeWay";
import { shiftPoint } from "./shiftPoint";
import { smoothFromBreaches } from "./smoothFromBreaches";

/** Directions around the motion, at equal angles. */
const SIDES: number = 8;
/** Lengths that are tried in each direction, at equal steps up to the extent. */
const SHIFTS: number = 8;
/** Part of such a step to which the first clear length is narrowed, so that a wide obstacle is passed closely too. */
const FINEST: number = 1 / 8;

/** The pose of one shift. */
interface IShifted {
  readonly pose: Float64Array;
  /** Whether it keeps all that is asked. */
  readonly clear: boolean;
}
/** Share by which a later side must be cheaper. Mirrored sides cost the same but for rounding. */
const CHEAPER: number = 1e-9;

/**
 * Lead the points of a site past each other on every side, and lay the least departure
 * through the nearest pose of each side that keeps all pairs apart.
 *
 * @param known The cheapest way so far.
 * @returns The cheapest way with it, and what the nearest pose misses, or `null` when a
 *   pose was clear.
 */
export function findSides(search: IWaySearch, site: IWaySite, start: IWayMiss, known: IWayFound | null): { readonly best: IWayFound | null; readonly miss: IWayMiss | null } {
  let best: IWayFound | null = known;
  let miss: IWayMiss | null = start;
  for (let side: number = 0; side < SIDES; ++side) {
    const angle: number = (2 * Math.PI * side) / SIDES;
    const pose: Float64Array | null = firstClear(Math.cos(angle), Math.sin(angle));
    if (pose === null) continue;
    miss = null;
    // The least curve under this one condition passes exactly through the pose.
    const slope: Float64Array = pose.map((value, k) => value / search.ease[k]!);
    const way: IWayFound | null = smoothFromBreaches(search, [{ share: site.share, slope, least: slope.reduce((sum, value, k) => sum + value * pose[k]!, 0) }], null, best === null ? Infinity : best.curve.measure * (1 - CHEAPER));
    if (way !== null) best = way;
  }
  return { best, miss };

  function firstClear(along: number, across: number): Float64Array | null {
    let short: Float64Array = new Float64Array(search.ease.length);
    let shift: number = 0;
    let clear: Float64Array | null = null;
    while (clear === null) {
      if (shift === SHIFTS) return null;
      const next: IShifted | null = tryShift(shift + 1, along, across, short);
      if (next === null) return null;
      if (next.clear) clear = next.pose;
      else {
        short = next.pose;
        shift += 1;
      }
    }
    for (let step: number = 1 / 2; step >= FINEST; step /= 2) {
      const next: IShifted | null = tryShift(shift + step, along, across, short);
      if (next === null) break;
      if (next.clear) clear = next.pose;
      else {
        short = next.pose;
        shift += step;
      }
    }
    return clear;
  }

  function tryShift(shift: number, along: number, across: number, from: Float64Array): IShifted | null {
    const length: number = (site.extent * shift) / SHIFTS;
    const pose: Float64Array | null = shiftPoint(search, site, [length * along, length * across], from);
    if (pose === null || !placeWay(search, site.share, pose)) return null;
    const left: IWayMiss | null = missAt(search, site.share);
    if (left !== null && miss !== null && left.missing < miss.missing) miss = left;
    return { pose, clear: left === null };
  }
}
