import type { IAutoMovieVector3 } from "@automovie/interface";

import { findHumanLateralReachLean } from "../reach-placement/findHumanLateralReachLean";

/**
 * Finds the least admitted lean whose shoulder reaches the target's
 * lateral line and lies within reach, or uses the lean limit.
 */
export function prepareHumanTrunkLateralReach(props: {
  shoulder: (degrees: number) => IAutoMovieVector3;
  target: IAutoMovieVector3;
  side: -1 | 1;
  reach: number;
  limit: number;
}): number {
  return findHumanLateralReachLean(props);
}
