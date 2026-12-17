/** Bernstein jets in the original phase units of one registered cubic span. */
export interface IRecoveryPlanarSpan {
  /** Start of this span in the saved chart. */
  readonly start: number;

  /**
   * Native phase width before summing with other spans.
   *
   * @exclusiveMinimum 0
   */
  readonly width: number;

  /** Scalar derivative nets by order, starting with position. */
  readonly u: number[][];

  /** Scalar derivative nets by order, starting with position. */
  readonly v: number[][];
}
