import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanSword,
} from "@automovie/interface";

import { HUMAN_SWORD_SPEED } from "./HUMAN_SWORD_SPEED";
import { HumanSwordCutAt } from "./HumanSwordCutAt";

/**
 * The cut at a blade's edge speed, 6 m/s at novice to 10 m/s at elite
 * (`SPEED.cut`, provisional): `cutAt` of that band.
 */
export const humanSwordCut: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanSword.ICut> =
  HumanSwordCutAt(HUMAN_SWORD_SPEED.cut);
