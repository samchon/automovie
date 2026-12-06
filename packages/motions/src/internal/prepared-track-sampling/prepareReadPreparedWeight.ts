import type { IAutoMovieMotionHumanPreparedTrackBase } from "@automovie/interface";

import { prepareReadPreparedScalar } from "./prepareReadPreparedScalar";

/**
 * A track's weight at a second: its own times the mask laid on it.
 */
export function prepareReadPreparedWeight(
  track: Pick<IAutoMovieMotionHumanPreparedTrackBase, "weight" | "mask">,
): (t: number) => number {
  const weight: ((t: number) => number) | undefined =
    track.weight === undefined
      ? undefined
      : prepareReadPreparedScalar(track.weight);
  const mask: ((t: number) => number) | undefined =
    track.mask === undefined
      ? undefined
      : prepareReadPreparedScalar(track.mask);
  return (t: number): number =>
    (weight === undefined ? 1 : weight(t)) *
    (mask === undefined ? 1 : mask(t));
}
