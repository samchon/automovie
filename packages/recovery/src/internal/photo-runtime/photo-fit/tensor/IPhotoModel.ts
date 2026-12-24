/**
 * Sufficient statistics of a ridge fit from silhouette widths to body controls.
 *
 * The widths of the first view precede those of the next in the same level
 * order. Each is a fraction of standing height. The controls describe the
 * generated bodies and cannot establish a person's age or sex.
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
  /** Mean of each control. */
  intercept: number[];
}
