import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { PrepareHumanFreeCurveFitSeed as Seed } from "./PrepareHumanFreeCurveFitSeed";
import type { PrepareHumanFreeCurveFitSeeds as Seeds } from "./PrepareHumanFreeCurveFitSeeds";

/**
 * A leg: its bones, their indices, and its goal and seed among a posture's.
 */
export interface IPrepareHumanFreeCurveFitLeg {
  names: readonly AutoMovieHumanoidBone[];
  hip: number;
  knee: number;
  foot: number;
  goal: (
    limbs: IAutoMovieMotionHumanPosture["limbs"],
  ) => IAutoMovieHumanLimbGoal | undefined;
  seed: (seeds: Seeds) => Seed;
}
