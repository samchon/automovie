/** One singular direction of a column-normalized design with its share of the right side. */
export interface IRecoveryDesignDirection {
  /** Unit direction over the normalized unknowns. */
  readonly vector: readonly number[];

  /**
   * Its singular value, zero for a direction that the design leaves open.
   *
   * @minimum 0
   */
  readonly singular: number;

  /** Part of the right side along the left direction. */
  readonly pull: number;
}
