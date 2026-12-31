/** Two parts that lie in each other, deeper than their assembly states, or that may do so. */
export interface IAssemblyOverlap {
  /** Uuid of the one part. */
  readonly first: string;

  /** Uuid of the other part. */
  readonly second: string;

  /**
   * Metres that a point of one was found to lie in the other. Another may lie deeper. `null` where
   * physics could not decide whether they lie deeper than is stated.
   */
  readonly depth: number | null;
}
