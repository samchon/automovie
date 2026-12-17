/** Shared Brown polynomial terms at one normalized camera ray. */
export interface IRecoveryPhotoBrownTerms {
  /**
   * Squared radius.
   *
   * @minimum 0
   */
  r2: number;

  /**
   * Fourth power of the radius.
   *
   * @minimum 0
   */
  r4: number;

  /** Isotropic radial multiplier. */
  radial: number;

  /** Twice the product of the normalized coordinates. */
  cross: number;

  /**
   * Tangential horizontal basis.
   *
   * @minimum 0
   */
  horizontal: number;

  /**
   * Tangential vertical basis.
   *
   * @minimum 0
   */
  vertical: number;
}
