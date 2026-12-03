import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGait,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { motionManner } from "../../compose/internal/motionManner";
import { WALK_FROUDE } from "../../compose/locomotion/WALK_FROUDE";
import { walkWalking } from "../../compose/locomotion/walkWalking";

/*
 * A mood's gait: the normal walk in the manner preset of the mood, a tempo
 * factor slowing the speed by itself (the Froude number by its square), with
 * the mood's lean.
 */
export function prepareHumanGaitMood(
  preset: IAutoMovieMotionManner,
  lean: number,
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGait.IParams>,
): IAutoMovieMotionHumanWalkGait {
  const manner: IAutoMovieMotionManner.IModifiers = motionManner(
    context,
    preset,
  );
  const walking: IAutoMovieMotionHumanWalkGait = walkWalking(
    WALK_FROUDE.normal / (manner.tempo * manner.tempo),
  );
  return {
    ...walking,
    step: (froude: number): number => manner.step * walking.step(froude),
    arms: {
      shoulder: manner.swing * walking.arms.shoulder,
      elbow: walking.arms.elbow,
      swing: manner.swing * walking.arms.swing,
    },
    lean,
  };
}
