import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IWaySearch } from "./IWaySearch";

/** Read how the point of B moves against that of A with each freedom, three numbers each. */
export function readLeans(
  { props, pairs, ease }: IWaySearch,
  index: number,
  share: number,
  departures: Float64Array,
  pointA: IAutoMovieVector3,
  pointB: IAutoMovieVector3,
): Float64Array {
  const { a, b } = pairs[index]!.pair;
  const { start, end } = props.interval;
  const second: number = start + (end - start) * share;
  const first: Float64Array = new Float64Array(3 * ease.length);
  const last: Float64Array = new Float64Array(3 * ease.length);
  props.lean(second, departures, a.link, pointA, first);
  props.lean(second, departures, b.link, pointB, last);
  return last.map((value, at) => value - first[at]!);
}
