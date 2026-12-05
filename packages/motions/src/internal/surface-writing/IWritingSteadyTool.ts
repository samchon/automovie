import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionPropHold,
} from "@automovie/interface";

/**
 * The steadying hand's parts.
 */
export interface IWritingSteadyTool {
  /**
   * The steadying arm.
   */
  primitive: IAutoMovieMotionHumanPrimitive;

  /**
   * Its grip on the tool.
   */
  contact: IAutoMovieMotionHumanContactWindow;

  /**
   * Its kept hold and fingers.
   */
  hold: IAutoMovieMotionPropHold;
}
