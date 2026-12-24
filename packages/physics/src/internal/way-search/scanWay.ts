import type { IClearanceEnd } from "../clearance/IClearanceEnd";
import type { IWayBreach } from "./IWayBreach";
import type { IWayCurve } from "./IWayCurve";
import type { IWayLimit } from "./IWayLimit";
import type { IWayMiss } from "./IWayMiss";
import type { IWayScan } from "./IWayScan";
import type { IWaySearch } from "./IWaySearch";
import { WAY_INSTANTS } from "./WAY_INSTANTS";
import { askedBeyond } from "./askedBeyond";
import { countsAt } from "./countsAt";
import { placeWay } from "./placeWay";
import { readDeparture } from "./readDeparture";
import { readRoom } from "./readRoom";
import { readWayPair } from "./readWayPair";

/**
 * Read a way at equal steps of time, and of each run of instants in which a pair misses
 * what is asked, or a freedom leaves its room, the deepest one.
 *
 * @param between Whether the instants halfway between the steps are read instead.
 * @returns `null` when an instant has no pose.
 */
export function scanWay(
  search: IWaySearch,
  curve: IWayCurve,
  between: boolean,
): IWayScan | null {
  const { pairs } = search;
  /** The runs of all pairs in their order, then those of both bounds of each freedom. */
  const breaches: IWayBreach[][] = pairs.map(() => []);
  const limits: IWayLimit[][] = Array.from(
    { length: 2 * search.ease.length },
    () => [],
  );
  /** The last instant at which each of them was missed. */
  const missed: Map<object, number> = new Map();
  let least: number = Math.min(...pairs.flatMap(({ held }) => held));
  let worst: IWayMiss | null = null;
  for (let instant: number = between
    ? 0
    : 1; instant < WAY_INSTANTS; ++instant) {
    const share: number = (instant + (between ? 0.5 : 0)) / WAY_INSTANTS;
    const departures: Float64Array = readDeparture(curve, share);
    if (!placeWay(search, share, departures)) return null;
    for (const [bound, value] of readRoom(search, share).entries()) {
      const freedom: number = Math.floor(bound / 2);
      const side: 1 | -1 = bound % 2 === 0 ? 1 : -1;
      const excess: number = side * (departures[freedom]! - value);
      if (excess < -ROUNDING * Math.abs(value))
        deepen(limits[bound]!, instant, { freedom, side, share, excess });
    }
    for (const [index, pair] of pairs.entries()) {
      if (!countsAt(search, pair, share)) continue;
      const asked: number = askedBeyond(search, pair, share);
      const { near }: IClearanceEnd = readWayPair(
        search,
        pair,
        Math.max(asked, least),
      );
      least = Math.min(least, near);
      if (near - asked >= -pair.rounding) continue;
      deepen(breaches[index]!, instant, { index, share, excess: near - asked });
      if (worst === null || -near > worst.missing)
        worst = { index, share, missing: Math.max(-near, 0) };
    }
  }
  if (
    worst !== null &&
    limits.every((runs) => runs.length === 0) &&
    (search.nearest === null ||
    worst.missing < search.nearest.missing)
  )
    search.nearest = worst;
  return { breaches: breaches.flat(), limits: limits.flat(), least };

  /** Keep the deepest instant of a run, the first of equal ones. */
  function deepen<T extends { readonly excess: number }>(
    runs: T[],
    instant: number,
    found: T,
  ): void {
    if (missed.get(runs) !== instant - 1) runs.push(found);
    else if (found.excess < runs[runs.length -
      1]!.excess)
      runs[runs.length -
      1] = found;
    missed.set(runs, instant);
  }
}

/** Share of its room by which a freedom may leave it, as rounding. */
const ROUNDING: number = 1e-6;
