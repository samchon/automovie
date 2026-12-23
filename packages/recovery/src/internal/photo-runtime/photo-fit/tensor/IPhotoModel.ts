/**
 * Sufficient statistics of a ridge fit to synthetic MPFB shapes.
 *
 * The 14 front widths precede the 14 side depths in the same level order.
 * Each is a fraction of standing height. Output axes follow MPFB's gender,
 * age, muscle, weight, proportions and height controls. They describe the
 * generated mesh and cannot establish a person's age or sex.
 */
export interface IPhotoModel {
  /** Column means in the training population. */
  mean: number[];
  /** Population standard deviations, with unit scale for constant columns. */
  scale: number[];
  /** Gram matrix of the standardized features, before regularization. */
  gram: number[][];
  /** Centered controls times standardized features, summed over samples. */
  cross: number[][];
  /** Mean of each synthetic control. */
  intercept: number[];
}
