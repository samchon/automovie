/** Which directions of its columns a matrix leaves unresolved. */
export interface IRecoveryColumnRank {
  /**
   * The singular values, relative to the largest one, of the unresolved
   * directions. The rank is the number of columns less their number.
   */
  weak: number[];

  /**
   * The smallest over the largest singular value of the matrix with columns of
   * unit length: 1 for perpendicular columns, 0 when a direction is unresolved.
   */
  ratio: number;

  /**
   * The columns that take part in an unresolved direction, in increasing order.
   * Their values can change together without changing the product.
   */
  unresolved: number[];
}
