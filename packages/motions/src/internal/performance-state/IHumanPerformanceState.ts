import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import type { IHumanPerformanceIndex } from "../action-placement/IHumanPerformanceIndex";

/**
 * A performance state with the index its placement fills, as
 * `HumanPerformanceState` builds it.
 */
export interface IHumanPerformanceState
  extends IAutoMovieMotionHumanPerformanceState {
  /**
   * Where each performer, prop, anchor and placed action sits, filled once by
   * the stage that declares or places it.
   */
  readonly index: IHumanPerformanceIndex;
}
