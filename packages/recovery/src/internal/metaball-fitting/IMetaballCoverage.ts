/** How well a field brackets the samples of a surface. */
export interface IMetaballCoverage {
  /** Whether the field's surface passes between the two offsets of every sample. */
  complete: boolean;

  /**
   * Share of the sampled area where it does.
   *
   * @minimum 0
   * @maximum 1
   */
  coverage: number;

  /**
   * Root mean square of the density's distance from one, without a unit.
   *
   * @minimum 0
   */
  residual: number;
}
