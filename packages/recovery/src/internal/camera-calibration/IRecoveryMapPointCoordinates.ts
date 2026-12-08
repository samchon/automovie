import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** The rotated world point and translated camera point. */
export interface IRecoveryMapPointCoordinates {
  rotated: AutoMovieVector3Tuple;
  camera: AutoMovieVector3Tuple;
}
