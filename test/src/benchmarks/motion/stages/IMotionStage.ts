import type { IAutoMovieMotionPerformance, IAutoMoviePerformanceReader } from "@automovie/interface";

/** A declared performance with what a measurement reads of it. */
export interface IMotionStage {
  readonly declaration: IAutoMovieMotionPerformance;
  readonly request: IAutoMoviePerformanceReader.IRequest;
  /** Every prop of the declaration, by id. */
  readonly props: readonly string[];
}
