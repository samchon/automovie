/** Output of log-space tempered median landmark weight normalization. */
export interface ILandmarkWeightNormalizationResult {
  /** Normalized weights of length L; invalid or degenerate entries are 0. */
  readonly normalized: Float64Array;
  /** Count of landmarks with valid coordinates and normal positive weights. */
  readonly validCount: number;
  /** Squared 2D bounding-box diagonal of valid landmarks, in px^2. */
  readonly diagSq: number;
  /** True when zero valid landmarks or a degenerate bounding box prevented normalization. */
  readonly degenerate: boolean;
}
