/** Input for log-space tempered median landmark weight normalization. */
export interface ILandmarkWeightNormalizationInput {
  /** Length 2 * L 2D pixel coordinates [x0, y0, ...]. */
  readonly points2d: Float64Array | Float32Array;
  /** Length L raw non-negative landmark confidence or inverse-variance weights. */
  readonly weights: Float64Array | Float32Array;
  /** Dimensionless median(w) * D_bbox^2 target (default 25_000). */
  readonly targetScale?: number;
  /** Tempering exponent on w_i / median(w) (default 0.25). */
  readonly power?: number;
  /** Minimum squared 2D bounding-box diagonal in px^2 (default 1e-6). */
  readonly minDiagSq?: number;
}
