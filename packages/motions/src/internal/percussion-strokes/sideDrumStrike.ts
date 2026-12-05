import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSideDrumStrike,
} from "@automovie/interface";

import { stickStrike } from "./stickStrike";

/**
 * One full stroke of a held drumstick on the fixed batter head of a side drum
 * (`stickStrike`): raised, thrown down onto the head and rebounding to the
 * height it was thrown from, as the full stroke is taught (Vic Firth, Drumset
 * Lessons 1-2,
 * https://ae.vicfirth.com/wp-content/uploads/FA-Drumset-Lessons-1-2.pdf).
 * Align `contact1` with a cue through the chain's `sync`. Events: `ready`,
 * `contact1`, `recover`.
 */
export function sideDrumStrike(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSideDrumStrike>,
): IAutoMovieMotionHumanPrepared {
  return stickStrike(context, {
    hand: context.params.hand,
    stick: context.params.stick,
    struck: { subject: context.params.drum, site: "head", axis: "drum" },
  });
}
