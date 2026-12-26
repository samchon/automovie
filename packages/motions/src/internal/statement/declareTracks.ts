import type { IAutoMovieStagingGroup, IAutoMovieStagingTracks } from "@automovie/interface";

import type { AutoMovieMotionSignal } from "../../primitives/pose/AutoMovieMotionSignal";
import { act } from "./act";
import { stated } from "./stated";

/** Keep the planned end outside the group that cancellation cuts. */
export function declareTracks(
  { body, rank, ...start }: AutoMovieMotionSignal.IStart,
  source: IAutoMovieStagingTracks["source"],
  ramp: number,
): IAutoMovieStagingGroup {
  return {
    ...act(start, () => ({ moments: [], way: [] })),
    tracks: stated({ body, rank, from: "begin", end: "end", into: "way", prefix: "signal", source, ramp }),
  };
}
