import type { IAutoMovieRecoveryMapProjection } from "@automovie/interface";

/** Point and camera derivatives at the same accepted pinhole coordinates. */
export interface IRecoveryPhotoProjection extends IAutoMovieRecoveryMapProjection {
  /** Pixel rows for the current intrinsic freedoms, empty for fixed calibration. */
  readonly intrinsicJacobian: [number[], number[]];
}
