/**
 * A first-order TOPP-RA constraint (`LinearJointVelocity`, with the limits
 * read at each gridpoint as `computeVelocityLimits` reads them): `lower <= q̇
 * <= upper` for quantities whose path derivative is `first`.
 */
export interface IHumanPathParameterizationVelocity {
  /**
   * Each quantity's derivative by s at each gridpoint.
   */
  first: readonly (readonly number[])[];

  /**
   * Each quantity's least rate at each gridpoint.
   */
  lower: readonly (readonly number[])[];

  /**
   * Each quantity's greatest rate at each gridpoint.
   */
  upper: readonly (readonly number[])[];
}
