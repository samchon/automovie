/** How a joint fit ended within its pixel limit. */
export interface IAutoMovieRecoveryPixelLimitReport {
  /**
   * How far the final cost can lie above the least one within the limit, in
   * squared pixels. Holds for a map that is convex near the result. Null for a
   * fit that did not converge, whose distance from the least cost is unknown.
   *
   * @minimum 0
   */
  gapPx2: number | null;

  /**
   * Smallest distance of an observation from the limit. Near zero, the limit
   * holds the fit back. At zero or below, an observation lies outside the limit,
   * and no map within it was found.
   */
  minimumSlackPx: number;
}
