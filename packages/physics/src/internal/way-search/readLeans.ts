import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IWaySearch } from "./IWaySearch";

/** Read how a point of B moves against one of A with each freedom, three numbers each. */
export function readLeans(
  { ease, pairs, props }: IWaySearch,
  index: number,
  second: number,
  departures: Float64Array,
  [pointA, pointB]: readonly [IAutoMovieVector3, IAutoMovieVector3],
): Float64Array {
  const { a, b } = pairs[index]!.pair;
  const first: Float64Array = new Float64Array(3 * ease.length);
  const last: Float64Array = new Float64Array(3 * ease.length);
  props.lean(second, departures, a.link, pointA, first);
  props.lean(second, departures, b.link, pointB, last);
  return last.map((value, at) => value - first[at]!);
}
