import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

import type { IClimbStairsFeetFoot } from "../IClimbStairsFeetFoot";

/**
 * A swing and the stance before it.
 */
export interface IInterval {
  start: number;
  end: number;
  standing: IClimbStairsFeetFoot;
  ratio: (t: number) => number;
  swing: (ratio: number) => IAutoMovieMotionHumanFoot.IPlacement;
}
