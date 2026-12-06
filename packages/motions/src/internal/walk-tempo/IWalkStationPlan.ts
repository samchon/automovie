import type { IAutoMovieMotionHumanActionPlan } from "@automovie/interface";

import type { WalkStationHorizontalRoot } from "../locomotion/WalkStationHorizontalRoot";

/**
 * The placed walking plan, with its exact horizontal-only projection when
 * available.
 */
export interface IWalkStationPlan extends IAutoMovieMotionHumanActionPlan {
  /**
   * The same horizontal coordinates that a root posture request would read.
   */
  horizontalRoot?: WalkStationHorizontalRoot;
}
