/**
 * The variables a hard equation of one variable fixes (Ipopt's
 * `make_parameter`): each such row has no live end, and its multiplier is
 * read from its variable's stationarity.
 */
export interface IHumanQuadraticInteriorRunFixed {
  /**
   * Each fixed variable.
   */
  variables: Int32Array;
  /**
   * The row fixing it.
   */
  rows: Int32Array;
  /**
   * The row's coefficient of it, scaled.
   */
  coefficients: Float64Array;
  /**
   * Its value, the row's bound over the coefficient, scaled.
   */
  values: Float64Array;
}
