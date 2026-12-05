import type {
  IAutoMovieMotionHumanTouchStance,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionPlan,
} from "@automovie/interface";
import type { IHumanTouchStanceContext } from "./IHumanTouchStanceContext";

/**
 * The chosen stance and the same base it was solved on.
 */
export interface IHumanTouchChosenStance {
  /**
   * The pose and remaining motions of the shoulder, heels and trunk.
   */
  stance: IAutoMovieMotionHumanTouchStance.IStance;

  /**
   * Builds the base over the touch's clock and its own support windows.
   */
  base: (
    context: IHumanTouchStanceContext,
    clock: IAutoMovieMotionClock,
  ) => IAutoMovieMotionHumanActionPlan;
}
