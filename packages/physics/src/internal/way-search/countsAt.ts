import type { IWayPair } from "./IWayPair";
import type { IWaySearch } from "./IWaySearch";

/** Whether a pair counts at a share of the interval. */
export function countsAt(
  { props }: IWaySearch,
  { after, until }: IWayPair,
  share: number,
): boolean {
  const { start, end } = props.interval;
  const second: number = share === 1 ? end : start + (end - start) * share;
  return second > after && second <= until;
}
