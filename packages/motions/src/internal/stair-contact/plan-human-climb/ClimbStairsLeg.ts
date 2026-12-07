import type { IAutoMovieVector3 } from "@automovie/interface";

import { type IClimbStairsFeetFoot } from "../IClimbStairsFeetFoot";
import type { IClimbStairsLegStep } from "./IClimbStairsLegStep";

/**
 * A leg's goal at a second, under a root, for its foot.
 */
export type ClimbStairsLeg = (
  t: number,
  root: IAutoMovieVector3,
  foot: IClimbStairsFeetFoot,
) => IClimbStairsLegStep;
