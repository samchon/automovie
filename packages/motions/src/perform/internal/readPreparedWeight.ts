import type { IAutoMovieMotionHumanPreparedTrackBase } from "@automovie/interface";

import { readPreparedScalar } from "./readPreparedScalar";

/*
 * A track's weight at a second: its own times the mask laid on it.
 */
export function readPreparedWeight(
  track: IAutoMovieMotionHumanPreparedTrackBase,
  seconds: number,
): number {
  return (
    (track.weight === undefined
      ? 1
      : readPreparedScalar(track.weight, seconds)) *
    (track.mask === undefined ? 1 : readPreparedScalar(track.mask, seconds))
  );
}
