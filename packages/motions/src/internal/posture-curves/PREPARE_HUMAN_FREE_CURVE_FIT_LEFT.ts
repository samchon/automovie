import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import type { IPrepareHumanFreeCurveFitLeg as ILeg } from "./IPrepareHumanFreeCurveFitLeg";

export const PREPARE_HUMAN_FREE_CURVE_FIT_LEFT: ILeg = {
  names: ["leftUpperLeg", "leftLowerLeg", "leftFoot"],
  hip: AutoMovieEngineBoneIndex.leftUpperLeg,
  knee: AutoMovieEngineBoneIndex.leftLowerLeg,
  foot: AutoMovieEngineBoneIndex.leftFoot,
  goal: (limbs) => limbs.leftLeg,
  seed: (seeds) => seeds.leftLeg,
};
