import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * A posture's limb goals without some limbs, the others in the order the
 * goals list them.
 * Parameter omitted: The limbs left out.
 * Returns: A reader of the limb goals, giving them without those.
 */
export function prepareHumanMountedPathsWithout(
  omitted: readonly AutoMovieHumanLimb[],
): (
  goals: IAutoMovieMotionHumanPosture["limbs"],
) => IAutoMovieMotionHumanPosture["limbs"] {
  let leftArm: boolean = true;
  let rightArm: boolean = true;
  let leftLeg: boolean = true;
  let rightLeg: boolean = true;
  for (const limb of omitted)
    switch (limb) {
      case "leftArm":
        leftArm = false;
        break;
      case "rightArm":
        rightArm = false;
        break;
      case "leftLeg":
        leftLeg = false;
        break;
      case "rightLeg":
        rightLeg = false;
        break;
    }
  return (
    goals: IAutoMovieMotionHumanPosture["limbs"],
  ): IAutoMovieMotionHumanPosture["limbs"] => {
    let kept: IAutoMovieMotionHumanPosture["limbs"] = {};
    for (const limb of Object.keys(goals) as AutoMovieHumanLimb[])
      switch (limb) {
        case "leftArm":
          if (leftArm) kept = { ...kept, leftArm: goals.leftArm };
          break;
        case "rightArm":
          if (rightArm) kept = { ...kept, rightArm: goals.rightArm };
          break;
        case "leftLeg":
          if (leftLeg) kept = { ...kept, leftLeg: goals.leftLeg };
          break;
        case "rightLeg":
          if (rightLeg) kept = { ...kept, rightLeg: goals.rightLeg };
          break;
      }
    return kept;
  };
}
