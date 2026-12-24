import type { IAutoMovieRecoveryPhotoEstimate } from "@automovie/interface";

/** Least-squares value of one measure. */
export interface IPhotoSolution {
  readonly value: number;
  readonly amplification: number;
  readonly readings: Omit<IAutoMovieRecoveryPhotoEstimate.IReading, "residual">[];
}
