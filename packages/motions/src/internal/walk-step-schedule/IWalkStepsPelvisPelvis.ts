import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanWalkSteps,
  IAutoMovieVector3,
} from "@automovie/interface";

import { type IWalkStepFootScheduled } from "./IWalkStepFootScheduled";
import { type IWalkStepFootStep } from "./IWalkStepFootStep";

/** The feet's schedules and the pelvis's path. */
export interface IWalkStepsPelvisPelvis {
  /**
   * The first left heel strike, seconds.
   */
  firstLeft: number;

  /**
   * Each foot's own footfalls.
   */
  own: Record<AutoMovieHumanSide, IWalkStepFootStep[]>;

  /**
   * A foot's scheduled state at a second.
   * Parameter side: The foot.
   * Parameter t: Action seconds.
   * Returns: The scheduled state.
   */
  foot: (
    side: AutoMovieHumanSide,
    t: number,
  ) => IWalkStepFootScheduled;

  /**
   * The pelvis path (`IAutoMovieMotionHumanWalkSteps.IPlan.root`).
   */
  root: (t: number, film?: number) => IAutoMovieVector3;

  /**
   * The stride's amount (`IAutoMovieMotionHumanWalkSteps.IPlan.amount`).
   */
  amount: IAutoMovieMotionHumanWalkSteps.IPlan["amount"];

  /**
   * Each foot's rocker hand-overs inside its stances, seconds, in order
   * (`walkStepFoot.rockers`).
   */
  rockers: Record<AutoMovieHumanSide, number[]>;
}
