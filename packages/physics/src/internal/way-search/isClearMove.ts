import type { IWayLayer } from "./IWayLayer";
import type { IWaySearch } from "./IWaySearch";
import { missAt } from "./missAt";
import { placeWay } from "./placeWay";

/** Read whether all pairs keep what is asked between two layers, while the departures change evenly. */
export function isClearMove(
  search: IWaySearch,
  from: IWayLayer,
  to: IWayLayer,
): boolean {
  for (let instant: number = 1; instant <= BETWEEN; ++instant) {
    const part: number = instant / (BETWEEN + 1);
    const share: number = from.site.share +
      (to.site.share -
      from.site.share) * part;
    if (
      !placeWay(search, share, from.pose.map((value, k) => value + (to.pose[k]! - value) * part))
    )
      return false;
    if (missAt(search, share) !== null) return false;
  }
  return true;
}

/** Instants that are read between two layers, at equal steps. */
const BETWEEN: number = 3;
