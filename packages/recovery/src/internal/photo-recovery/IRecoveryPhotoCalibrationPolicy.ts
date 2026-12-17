/** Capture-specific numerical and physical requirements for a single lens. */
export interface IRecoveryPhotoCalibrationPolicy {
  /** A pinhole input must already be distortion-corrected. */
  readonly model: "pinhole" | "brown";

  /**
   * Initial homography support radius in pixels, allowing lens displacement.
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
