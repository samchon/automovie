import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * The limbs with one limb's goal set.
 */
export function lay(
  limbs: IAutoMovieMotionHumanPosture["limbs"],
  limb: AutoMovieHumanLimb,
  goal: IAutoMovieHumanLimbGoal,
): IAutoMovieMotionHumanPosture["limbs"] {
  if (limb === "leftArm") return { ...limbs, leftArm: goal };
  if (limb === "rightArm") return { ...limbs, rightArm: goal };
  if (limb === "leftLeg") return { ...limbs, leftLeg: goal };
  return { ...limbs, rightLeg: goal };
}
