import type { IAutoMovieVector3 } from "@automovie/interface";

/** A placed hand point and any visible violation of its elbow rule. */
export interface ITraceDisplay {
  point: IAutoMovieVector3;
  problem?: string;
}
