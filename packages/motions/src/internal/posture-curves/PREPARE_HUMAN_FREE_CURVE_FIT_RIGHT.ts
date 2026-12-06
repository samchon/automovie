import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import type { IPrepareHumanFreeCurveFitLeg as ILeg } from "./IPrepareHumanFreeCurveFitLeg";

export const PREPARE_HUMAN_FREE_CURVE_FIT_RIGHT: ILeg = {
  names: ["rightUpperLeg", "rightLowerLeg", "rightFoot"],
  hip: AutoMovieEngineBoneIndex.rightUpperLeg,
  knee: AutoMovieEngineBoneIndex.rightLowerLeg,
  foot: AutoMovieEngineBoneIndex.rightFoot,
  goal: (limbs) => limbs.rightLeg,
  seed: (seeds) => seeds.rightLeg,
};
