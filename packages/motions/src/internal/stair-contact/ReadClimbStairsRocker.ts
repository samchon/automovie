import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IClimbStairsRockerRocked } from "./IClimbStairsRockerRocked";

/**
 * A rocker with a fixed ankle orbit read at its current hip and bearing load.
 */
export type ReadClimbStairsRocker = (
  hip: IAutoMovieVector3,
  dorsal: number,
) => IClimbStairsRockerRocked;
