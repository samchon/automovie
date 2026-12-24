import type { IWaySearch } from "./IWaySearch";

/**
 * Place all links at a share of the interval with the given departures.
 *
 * @returns Whether there is such a pose, and it may still be placed.
 */
export function placeWay(
  search: IWaySearch,
  share: number,
  departures: Float64Array,
): boolean {
  const { props, places } = search;
  if (search.placed >= props.most) {
    search.spent = true;
    return false;
  }
  search.placed += 1;
  const { start, end } = props.interval;
  return props.pose(start + (end - start) * share, departures, places);
}
