import type {
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanJoints,
} from "@automovie/interface";

/** State a pitched exercise key. */
export function standingWorkoutPitched(
  pitch: number,
  neck: number,
  joints: IAutoMovieMotionHumanJoints.Angles,
): IAutoMovieMotionHumanExerciseKey.IKey {
  return {
    yaw: 0,
    pitch,
    roll: 0,
    lift: 0,
    joints: { neck: [neck, 0, 0], ...joints },
  };
}
