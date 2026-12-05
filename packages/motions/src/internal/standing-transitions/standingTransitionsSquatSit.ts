import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanLexiconPoseParams, IAutoMovieMotionHumanPrepared } from "@automovie/interface";
import { HUMAN_STANCE_SQUAT_SIT } from "../ground-contact/posture-presets/HUMAN_STANCE_SQUAT_SIT";
import { AutoMovieMotionHumanEveryday } from "../../everyday/AutoMovieMotionHumanEveryday";

/**
 * Sink into a full squat on raised heels, hold for three seconds and rise.
 */
export function standingTransitionsSquatSit(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanLexiconPoseParams["squatSit"]
  >,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanEveryday.crouch({
    ...context,
    params: { ...context.params, ...HUMAN_STANCE_SQUAT_SIT },
  });
}
