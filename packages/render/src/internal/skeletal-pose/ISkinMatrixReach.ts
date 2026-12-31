/** How far an affine matrix can carry a point. */
export interface ISkinMatrixReach {
  /** Bound of how much the linear part lengthens a vector. */
  readonly norm: number;

  /**
   * Root of the summed squares of the linear part. It bounds the length of the sums that a
   * product with a unit vector makes of its absolute terms, which its rounding follows. In a chain
   * of matrices the product of these bounds the terms in any order of multiplication.
   */
  readonly size: number;

  /** Length of the translation, metres. */
  readonly shift: number;
}
