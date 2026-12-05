import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanLexiconPoseParams, IAutoMovieMotionHumanPrepared } from "@automovie/interface";
import { HUMAN_SEAT_KNEEL_BRIEFLY } from "../ground-contact/posture-presets/HUMAN_SEAT_KNEEL_BRIEFLY";
import { AutoMovieMotionHumanEveryday } from "../../everyday/AutoMovieMotionHumanEveryday";

/**
 * Kneel, hold for one second, then rise.
 */
export function standingTransitionsKneelBriefly(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanLexiconPoseParams["kneelBriefly"]
  >,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanEveryday.kneel({
    ...context,
    params: { ...context.params, ...HUMAN_SEAT_KNEEL_BRIEFLY },
  });
}
