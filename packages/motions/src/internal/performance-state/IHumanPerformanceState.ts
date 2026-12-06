import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import type { IHumanPerformanceIndex } from "../action-placement/IHumanPerformanceIndex";
import type { IHumanActionEventPlacement } from "../performance-cues/IHumanActionEventPlacement";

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

  /**
   * By a schedule entry's walk-order index, the entry with the plan and clock
   * of the segment it placed, recorded when the entry is placed for a person
   * with layers.
   */
  readonly placements: (IHumanActionEventPlacement | undefined)[];
}
