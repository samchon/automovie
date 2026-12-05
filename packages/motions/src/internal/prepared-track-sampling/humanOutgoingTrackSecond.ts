import { AutoMovieEngineMath } from "@automovie/engine";

/** The instant still owned by a track whose interval ends at the sample. */
export function humanOutgoingTrackSecond(time: number, end: number): number {
  return time === end ? AutoMovieEngineMath.adjacentFloat64(time, false) : time;
}
