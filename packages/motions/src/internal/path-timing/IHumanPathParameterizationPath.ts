/**
 * A path at its gridpoints, as TOPP-RA reads it (`parametrizeHumanPath`).
 */
export interface IHumanPathParameterizationPath {
  /**
   * The gridpoints s_0 < ... < s_N, the path's interval's ends included.
   */
  gridpoints: readonly number[];

  /**
   * Each coordinate's first derivative q'(s) at each gridpoint.
   */
  first: readonly (readonly number[])[];

  /**
   * Each coordinate's second derivative q''(s) at each gridpoint.
   */
  second: readonly (readonly number[])[];
}
