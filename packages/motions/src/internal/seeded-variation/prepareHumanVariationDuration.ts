import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { HUMAN_VARIATION_SPREADS } from "./HUMAN_VARIATION_SPREADS";
import { humanVariationDrawScalar } from "../../compose/internal/humanVariationDrawScalar";

/**
 * A phase's duration with its offset.
 *
 * The offset is in seconds with spread `SPREADS.duration`. Its bound is half
 * the duration, so a phase is never shorter than 0.5 or longer than 1.5 of
 * its length and a clock built from varied phases keeps its instants in
 * order. A span physics fixes is not passed through.
 * Parameter source: The action's variation; absent, the duration itself is
 * returned.
 * Parameter key: The slot key.
 * Returns: The reader of the varied duration, seconds, from the phase's
 * duration, seconds.
 */
export function prepareHumanVariationDuration(
  source: IAutoMovieMotionHumanVariation.ISource | undefined,
  key: string,
): (duration: number) => number {
  if (source === undefined) return (duration: number): number => duration;
  return (duration: number): number =>
    duration +
    humanVariationDrawScalar(
      source,
      key,
      "timing",
      HUMAN_VARIATION_SPREADS.duration,
      1,
      0.5 * duration,
    );
}
