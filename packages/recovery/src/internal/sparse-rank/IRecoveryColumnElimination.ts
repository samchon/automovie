/** An elimination order of matrix columns with the triangle it leads to. */
export interface IRecoveryColumnElimination {
  /** The column eliminated at each position. */
  columns: Int32Array;

  /** The position of each column. */
  positions: Int32Array;

  /**
   * For each position, the later positions that can become nonzero in its row
   * of the triangle, in increasing order.
   */
  patterns: Int32Array[];
}
