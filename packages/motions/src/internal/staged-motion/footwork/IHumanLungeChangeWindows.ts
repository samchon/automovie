import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionPropHold,
} from "@automovie/interface";

/**
 * The grip windows and the hold of one action.
 */
export interface IHumanLungeChangeWindows {
  /**
   * The line and whip grips.
   */
  contacts: IAutoMovieMotionHumanContactWindow[];

  /**
   * The whip's hold after the action.
   */
  holds: IAutoMovieMotionPropHold[];
}
