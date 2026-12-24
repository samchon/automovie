import type { IAutoMoviePolylineFit } from "@automovie/interface";

/** One border path of a chart with the curve through it. */
export interface IRecoveryChartPath {
  fit: IAutoMoviePolylineFit;

  /** Each observed point's place on the curve, increasing from 0 to 1. */
  parameters: number[];

  /** The ends of the curve's spans, increasing from 0 to 1. */
  knots: number[];
}
