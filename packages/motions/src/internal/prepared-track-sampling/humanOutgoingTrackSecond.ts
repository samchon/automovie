import { AutoMovieCoreMath } from "@automovie/core";

/** The instant still owned by a track whose interval ends at the sample. */
export function humanOutgoingTrackSecond(time: number, end: number): number {
  return time === end ? AutoMovieCoreMath.adjacentFloat64(time, false) : time;
}
