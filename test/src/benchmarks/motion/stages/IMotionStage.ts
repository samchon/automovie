import type { IAutoMovieMotionPerformance, IAutoMoviePerformanceReader } from "@automovie/interface";

/** A declared performance with what a measurement reads of it. */
export interface IMotionStage {
  /** The performance to prepare. */
  readonly declaration: IAutoMovieMotionPerformance;

  /** What the reader is prepared to answer. */
  readonly request: IAutoMoviePerformanceReader.IRequest;

  /** Every prop of the declaration, by id. */
  readonly props: readonly string[];
}
