import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLexiconParams,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import { AutoMovieMotionHumanEveryday } from "../../everyday/AutoMovieMotionHumanEveryday";
import { HUMAN_STANCE_MOUNTAIN_POSE } from "../../internal/ground-contact/posture-presets/HUMAN_STANCE_MOUNTAIN_POSE";

/**
 * The mountain pose of yoga: standing still ten seconds (provisional).
 */
export function humanSportWorkoutMountainPose(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanLexiconParams["sportWorkout"]["mountainPose"]
  >,
): IAutoMovieMotionHumanPrepared {
  return {
    ...AutoMovieMotionHumanEveryday.stand({
      ...context,
      params: { ...context.params, ...HUMAN_STANCE_MOUNTAIN_POSE },
    }),
    family: "stand",
  };
}
