import type { IRecoveryPhotoLensModel } from "./IRecoveryPhotoLensModel";

/** Capture-specific numerical and physical requirements for a single lens. */
export interface IRecoveryPhotoCalibrationPolicy {
  /**
   * Lens model, by name or as functions of the caller. A pinhole input must
   * already be distortion-corrected.
   */
  readonly model: IRecoveryPhotoLensModel.Id | IRecoveryPhotoLensModel;

  /**
   * Fit two focal lengths, or one for square pixels.
   *
   * @default "separate"
   */
  readonly focal?: "separate" | "shared";

  /**
   * Parameters that are not fitted, out of `skew`, `cx`, `cy` and the
   * coefficients of the model. The principal point stays at the centre of the
   * picture and everything else at zero. Every one of `skew`, `cx`, `cy` and a
   * shared focal length needs fewer boards: two orientations fix a lens without
   * skew.
   *
   * @default []
   */
  readonly held?: readonly string[];

  /**
   * Initial homography support radius in pixels. It allows for the displacement
   * of the lens. A model that bends straight lines without coefficients is
   * applied first.
   *
   * @exclusiveMinimum 0
   */
  readonly supportPx: number;

  /**
   * Required fraction of identified anchor corners in each consensus.
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  readonly minimumSupport: number;

  /**
   * Target probability of drawing four members of the final support under
   * independent uniform sampling. This does not guarantee a nonsingular
   * homography. Only draws that fix a homography advance the stopping count.
   * Without a target all allowed trials run unless every corner fits.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly samplingConfidence?: number;

  /**
   * Pairwise Cauchy loss scale in pixels.
   *
   * @exclusiveMinimum 0
   */
  readonly lossPx: number;

  /**
   * Maximum allowed Euclidean error for every retained and held-out corner.
   *
   * @exclusiveMinimum 0
   */
  readonly tolerancePx: number;

  /**
   * Smallest allowed singular-value ratio on the constrained subspace.
   *
   * @exclusiveMinimum 0
   * @exclusiveMaximum 1
   */
  readonly minimumRatio: number;

  /**
   * Largest ratio of the homogeneous residual direction to the fifth singular value.
   *
   * @minimum 0
   * @exclusiveMaximum 1
   */
  readonly maximumNullRatio: number;

  /**
   * Stopping threshold for the column-normalized objective gradient in pixels.
   *
   * @exclusiveMinimum 0
   */
  readonly gradientPx: number;

  /**
   * Reproducible sampling seed.
   *
   * @type uint32
   * @minimum 0
   * @maximum 4294967295
   */
  readonly seed: number;
}
