import type {
  IAutoMovieStagingGroup,
  IAutoMovieStagingTracks,
} from "@automovie/interface";

import type { AutoMovieMotionSignal } from "../../primitives/pose/AutoMovieMotionSignal";
import type { IActParts } from "./IActParts";
import { labelled } from "./labelled";
import { stated } from "./stated";

const { act } = labelled("Signal");

/** Keep the planned end outside the group that cancellation cuts. */
export function declareTracks(
  { body, rank, ...start }: AutoMovieMotionSignal.IStart,
  source: IAutoMovieStagingTracks["source"],
  ramp: number,
): IAutoMovieStagingGroup {
  return {
    ...act(start, (): IActParts => ({ moments: [], way: [] })),
    tracks: stated({
      body,
      rank,
      from: "begin",
      end: "end",
      into: "way",
      prefix: "signal",
      source,
      ramp,
    }),
  };
}
