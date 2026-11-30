import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanSideDrumStrike,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { stickStrike } from "./stickStrike";

/*
 * One full stroke of a held drumstick on the fixed batter head of a side drum
 * (`stickStrike`): raised, thrown down onto the head and rebounding to the
 * height it was thrown from, as the full stroke is taught (Vic Firth, Drumset
 * Lessons 1-2,
 * https://ae.vicfirth.com/wp-content/uploads/FA-Drumset-Lessons-1-2.pdf).
 * Align `contact1` with a cue through the chain's `sync`. Events: `ready`,
 * `contact1`, `recover`.
 */
export const sideDrumStrike: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanSideDrumStrike> =
  AutoMovieMotionHumanAuthoring.law({
    name: "sideDrumStrike",
    interrupts: {},
    plan: planSideDrumStrike,
  });

/*
 * The stroke on the drum's `head`.
 */
function planSideDrumStrike(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSideDrumStrike>,
): IAutoMovieMotionHumanAuthoring.IAct {
  return stickStrike(context, {
    hand: context.params.hand,
    stick: context.params.stick,
    struck: { subject: context.params.drum, site: "head", axis: "drum" },
  });
}
