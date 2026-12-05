import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanLexiconPoseParams, IAutoMovieMotionHumanPrepared } from "@automovie/interface";
import { HUMAN_SEAT_TAKE_A_KNEE } from "../ground-contact/posture-presets/HUMAN_SEAT_TAKE_A_KNEE";
import { AutoMovieMotionHumanEveryday } from "../../everyday/AutoMovieMotionHumanEveryday";

/**
 * Lower onto the requested knee support and stay down for three seconds.
 */
export function standingTransitionsTakeAKnee(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanLexiconPoseParams["takeAKnee"]
  >,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanEveryday.kneel({
    ...context,
    params: { ...context.params, ...HUMAN_SEAT_TAKE_A_KNEE },
  });
}
