/**
 * The design rows of one chart leaf and its normal block over the leaf's own sixteen
 * coefficients, before normalization and control relations.
 */
export interface IRecoveryChartLeafBlock {
  /** Every value of the observations of which the rows were laid, in their order. */
  readonly values: Float64Array;

  /** Where the rows of each observation begin, with the number of rows as the last entry. */
  readonly starts: Int32Array;

  /** Twenty numbers for each row: sixteen coefficients, the target and the mass. */
  readonly rows: Float64Array;

  /** The 16 by 16 weighted sum of the products of the coefficients, row by row. */
  readonly gram: Float64Array;
}
