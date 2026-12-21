import type { IAutoMovieVector3 } from "@automovie/interface";

/** Closed-form ballistic flight duration and launch velocity. */
export interface IBallisticLaunchResult {
  readonly seconds: number;
  readonly velocity: IAutoMovieVector3;
}
