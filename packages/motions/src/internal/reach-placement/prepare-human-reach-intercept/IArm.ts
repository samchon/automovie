import type { AutoMovieHumanSide, IAutoMovieMotionError, IAutoMovieResult } from "@automovie/interface";

import type { IReading } from "./IReading";

/**
 * One hand that may meet the prop, read at a second.
 */
export interface IArm {
  side: AutoMovieHumanSide;
  read(t: number): IAutoMovieResult<IReading, IAutoMovieMotionError, null>;
}
