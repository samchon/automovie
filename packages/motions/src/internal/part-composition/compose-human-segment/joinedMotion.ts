import type {
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { joinHumanParts } from "../joinHumanParts";
import { orderHumanTracks } from "../orderHumanTracks";

/**
 * The action's and the layers' motion with the overlays used written over it.
 */
export function joinedMotion(
  parts: readonly IAutoMovieMotionHumanPreparedPart[],
  end: number,
): IAutoMovieMotionHumanPrepared {
  const joined: IAutoMovieMotionHumanPreparedPart = joinHumanParts(parts);
  return {
    ...joined,
    end: end,
    interrupts: {},
    tracks: orderHumanTracks(joined.tracks, joined.inputs),
  };
}
