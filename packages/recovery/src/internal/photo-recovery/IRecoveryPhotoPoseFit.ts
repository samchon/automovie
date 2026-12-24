import type { IAutoMovieRecoveryMapPose } from "@automovie/interface";

/** A camera pose fitted to known points, with what the points say of it. */
export interface IRecoveryPhotoPoseFit {
  readonly pose: IAutoMovieRecoveryMapPose;

  /** Half the sum of the squared weighted residuals, with those of a prior. */
  readonly cost: number;

  /** Distance of every point from its pixel. */
  readonly errorsPx: readonly number[];

  /**
   * The same distance for a camera fitted without that point, to first order.
   * Null where the other points do not hold the camera.
   */
  readonly heldOutErrorsPx: readonly (number | null)[];

  /**
   * Inverse normal matrix of the weighted residuals over three turns about the
   * camera axes and three shifts. A turn that was not fitted has zeros.
   */
  readonly inverse: readonly (readonly number[])[];
}
