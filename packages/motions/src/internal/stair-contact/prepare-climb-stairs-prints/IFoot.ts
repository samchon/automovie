import type { IAutoMovieMotionHumanClearance } from "@automovie/interface";

import type { IClimbStairsPrintsPrints } from "../IClimbStairsPrintsPrints";

/**
 * One foot's share of the prepared footprints.
 */
export interface IFoot {
  goal: IClimbStairsPrintsPrints["goals"]["left"];
  sole: IAutoMovieMotionHumanClearance.IPoint[];
  print: IClimbStairsPrintsPrints["print"]["left"];
  required: IClimbStairsPrintsPrints["required"]["left"];
}
