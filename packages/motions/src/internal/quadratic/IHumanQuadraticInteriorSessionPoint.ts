/**
 * A converged primal-dual point in the program's own units: the variables `x
 * = D x-bar`, and per row end (2r the upper, 2r + 1 the lower) its slack `t =
 * t-bar / E`, its excess `e = e-bar / E`, and its two multipliers `E
 * lambda-bar / c` and `E nu-bar / c`.
 */
export interface IHumanQuadraticInteriorSessionPoint {
  /**
   * The variables.
   */
  x: Float64Array;

  /**
   * Each end's slack.
   */
  t: Float64Array;

  /**
   * Each end's multiplier.
   */
  lambda: Float64Array;

  /**
   * Each soft end's excess.
   */
  e: Float64Array;

  /**
   * Each soft end's excess multiplier.
   */
  nu: Float64Array;
}
