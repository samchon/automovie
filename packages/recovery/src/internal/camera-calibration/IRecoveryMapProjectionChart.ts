import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

/** A calibrated pixel and its camera-coordinate gradient. */
export interface IRecoveryMapProjectionChart {
  pixel: AutoMovieVector2Tuple;
  gradient: [AutoMovieVector3Tuple, AutoMovieVector3Tuple];
}
