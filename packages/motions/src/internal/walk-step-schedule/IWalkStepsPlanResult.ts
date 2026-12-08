import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanWalkSteps,
} from "@automovie/interface";

import type { IWalkStepsOpening } from "./IWalkStepsOpening";
import { type IWalkStepsPelvisPelvis } from "./IWalkStepsPelvisPelvis";

/** Footfall times, rocker landmarks and prepared pelvis on one walk clock. */
export interface IWalkStepsPlanResult extends Omit<
  IAutoMovieMotionHumanWalkSteps.IPlan,
  "foot" | "root"
> {
  opening: IWalkStepsOpening;
  rockers: Record<AutoMovieHumanSide, number[]>;
  walked: readonly number[];
  foot: IWalkStepsPelvisPelvis["foot"];
  root: IWalkStepsPelvisPelvis["root"];
}
