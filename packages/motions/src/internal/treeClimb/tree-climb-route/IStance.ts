import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

import type { IHold as ITreeClimbRouteHold } from "./IHold";

/**
 * A stance of holds.
 */
export interface IStance {
  /**
   * The holds.
   */
  holds: ITreeClimbRouteHold[];

  /**
   * The event the stance is held at.
   */
  event: string;

  /**
   * The pose the stance's solve stays nearest.
   */
  prefer?: IAutoMovieMotionHumanLieDown.IPose;

  /** The preferred pose while some of the stance's old holds still bear. */
  approach?: IAutoMovieMotionHumanLieDown.IPose;
}
