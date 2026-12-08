import type {
  IAutoMovieMotionHumanJoints,
} from "@automovie/interface";

/** Name the angles shared by the two arms. */
export function standingWorkoutArms(
  upper: readonly [number, number, number],
  elbow: number,
): IAutoMovieMotionHumanJoints.Angles {
  return {
    leftUpperArm: upper,
    rightUpperArm: upper,
    leftLowerArm: [elbow, 0, 0],
    rightLowerArm: [elbow, 0, 0],
  };
}
