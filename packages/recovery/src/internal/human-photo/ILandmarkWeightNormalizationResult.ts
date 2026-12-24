/** Weights that divide squared pixel residuals by their variances. */
export interface ILandmarkWeightNormalizationResult {
  /**
   * One weight for each landmark, in inverse squared pixels: the inverse of the
   * variance of its position. A landmark that was left out has 0. A sum of
   * weighted squares is then a chi-square and adds to other such sums as it is.
   */
  readonly normalized: Float64Array;
  /** Number of landmarks with a positive score. */
  readonly validCount: number;
  /** Squared diagonal of the box around these landmarks, in squared pixels. */
  readonly diagSq: number;
  /** Error in pixels of a landmark with the middle score, or 0 if undecided. */
  readonly errorPx: number;
  /** True if no landmark is left or all of them lie in one point. */
  readonly degenerate: boolean;
}
