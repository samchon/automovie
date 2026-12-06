import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { ISideBones } from "./ISideBones";

export const RIGHT: ISideBones = {
  hand: "rightHand",
  lowerArm: "rightLowerArm",
  upperArm: "rightUpperArm",
  handIndex: AutoMovieEngineBoneIndex.rightHand,
  lowerArmIndex: AutoMovieEngineBoneIndex.rightLowerArm,
  upperArmIndex: AutoMovieEngineBoneIndex.rightUpperArm,
  goal: (limbs): IAutoMovieHumanLimbGoal | undefined => limbs.rightArm,
  arm: (goal): IAutoMovieMotionHumanPosture["limbs"] => ({ rightArm: goal }),
};
