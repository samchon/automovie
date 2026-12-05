import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Oriented face normal and unsigned area in registered units. */
export interface IRecoveryChartFaceMeasurement {
  normal: AutoMovieVector3Tuple;
  length: number;
  areaMm2: number;
}
