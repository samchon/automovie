import type { IAutoMovieVector3 } from "@automovie/interface";

/** The reciprocal horizontal displacement of both gait roots at one time. */
export interface IRootCorrection {
  first: IAutoMovieVector3;
  second: IAutoMovieVector3;
}
