import type {
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanJoints,
} from "@automovie/interface";

/** State an upright exercise key. */
export function standingWorkoutUpright(
  joints: IAutoMovieMotionHumanJoints.Angles,
): IAutoMovieMotionHumanExerciseKey.IKey {
  return { yaw: 0, pitch: 0, roll: 0, lift: 0, joints };
}
