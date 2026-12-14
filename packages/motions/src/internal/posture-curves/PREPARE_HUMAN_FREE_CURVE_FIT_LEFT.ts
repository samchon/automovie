import { AutoMovieCoreBoneIndex } from "@automovie/core";

import type { IPrepareHumanFreeCurveFitLeg as ILeg } from "./IPrepareHumanFreeCurveFitLeg";

export const PREPARE_HUMAN_FREE_CURVE_FIT_LEFT: ILeg = {
  names: ["leftUpperLeg", "leftLowerLeg", "leftFoot"],
  hip: AutoMovieCoreBoneIndex.leftUpperLeg,
  knee: AutoMovieCoreBoneIndex.leftLowerLeg,
  foot: AutoMovieCoreBoneIndex.leftFoot,
  goal: (limbs) => limbs.leftLeg,
  seed: (seeds) => seeds.leftLeg,
};
