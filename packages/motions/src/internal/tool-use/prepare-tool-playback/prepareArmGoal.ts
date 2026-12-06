import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * A reader of the side's arm goal.
 */
export function prepareArmGoal(
  side: AutoMovieHumanSide,
): (
  limbs: IAutoMovieMotionHumanPosture["limbs"],
) => IAutoMovieHumanLimbGoal | undefined {
  return side === "left"
    ? ({ leftArm }) => leftArm
    : ({ rightArm }) => rightArm;
}
