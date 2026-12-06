import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One leg of a stepped route: its end and the points it passes.
 */
export interface IRouteLeg {
  to: IAutoMovieVector3;
  via: IAutoMovieVector3[];
}
