import { AutoMovieCoreBoneIndex } from "@automovie/core";

import type { IPrepareHumanFreeCurveFitLeg as ILeg } from "./IPrepareHumanFreeCurveFitLeg";

export const PREPARE_HUMAN_FREE_CURVE_FIT_RIGHT: ILeg = {
  names: ["rightUpperLeg", "rightLowerLeg", "rightFoot"],
  hip: AutoMovieCoreBoneIndex.rightUpperLeg,
  knee: AutoMovieCoreBoneIndex.rightLowerLeg,
  foot: AutoMovieCoreBoneIndex.rightFoot,
  goal: (limbs) => limbs.rightLeg,
  seed: (seeds) => seeds.rightLeg,
};
