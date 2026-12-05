/**
 * A second-order TOPP-RA constraint (`LinearJointAcceleration`): `lower <= q̈
 * <= upper` for the path's own coordinates, `q̈ = q'(s) u + q''(s) x`.
 */
export interface IHumanPathParameterizationAcceleration {
  /**
   * Each coordinate's least acceleration.
   */
  lower: readonly number[];

  /**
   * Each coordinate's greatest acceleration.
   */
  upper: readonly number[];
}
