import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { ISideBones } from "./ISideBones";

export const LEFT: ISideBones = {
  hand: "leftHand",
  lowerArm: "leftLowerArm",
  upperArm: "leftUpperArm",
  handIndex: AutoMovieEngineBoneIndex.leftHand,
  lowerArmIndex: AutoMovieEngineBoneIndex.leftLowerArm,
  upperArmIndex: AutoMovieEngineBoneIndex.leftUpperArm,
  goal: (limbs): IAutoMovieHumanLimbGoal | undefined => limbs.leftArm,
  arm: (goal): IAutoMovieMotionHumanPosture["limbs"] => ({ leftArm: goal }),
};
