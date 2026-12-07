import type {
  IAutoMovieMotionHumanJoints,
} from "@automovie/interface";

/** Name the angles shared by the two bearing legs. */
export function standingWorkoutLegs(
  hip: number,
  knee: number,
  ankle: number,
): IAutoMovieMotionHumanJoints.Angles {
  return {
    leftUpperLeg: [hip, 0, 0],
    rightUpperLeg: [hip, 0, 0],
    leftLowerLeg: [knee, 0, 0],
    rightLowerLeg: [knee, 0, 0],
    leftFoot: [ankle, 0, 0],
    rightFoot: [ankle, 0, 0],
  };
}
