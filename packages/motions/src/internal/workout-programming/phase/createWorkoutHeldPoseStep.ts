import type {
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanWorkoutKind,
} from "@automovie/interface";

/**
 * Build a held pose between the reach and reachEnd cues.
 *
 * Duration and hold use seconds.
 */
export function createWorkoutHeldPoseStep(
  key: IAutoMovieMotionHumanExerciseKey.IKey,
  duration: number,
  hold: number,
): IAutoMovieMotionHumanWorkoutKind.IStep {
  return {
    key,
    duration: duration,
    hold,
    held: true,
    leave: "reach",
    event: "reachEnd",
  };
}
