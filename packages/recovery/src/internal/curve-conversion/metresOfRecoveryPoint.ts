import type { AutoMovieVector3Tuple, IAutoMovieVector3 } from "@automovie/interface";

/** A control of a surface in metres from an observed point in millimetres. */
export function metresOfRecoveryPoint(
  pointMm: Readonly<AutoMovieVector3Tuple>,
): IAutoMovieVector3 {
  return { x: pointMm[0] * 0.001, y: pointMm[1] * 0.001, z: pointMm[2] * 0.001 };
}
