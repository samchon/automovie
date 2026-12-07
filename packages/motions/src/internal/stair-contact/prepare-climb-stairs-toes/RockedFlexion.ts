import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IClimbStairsFeetFoot } from "../IClimbStairsFeetFoot";

/**
 * The toe extension a foot's rocker takes under its share of the weight.
 */
export type RockedFlexion = (
  foot: IClimbStairsFeetFoot,
  hip: IAutoMovieVector3,
  load: number,
) => number;
