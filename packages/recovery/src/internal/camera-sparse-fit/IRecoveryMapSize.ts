/** Counts that decide how large the matrices of a joint fit are. */
export interface IRecoveryMapSize {
  /** Registered cameras, at least two. */
  readonly cameras: number;

  /** Landmarks of the map. */
  readonly landmarks: number;

  /** Observations of all landmarks together. */
  readonly observations: number;

  /**
   * Unknowns of all cameras together. Without it, those of a map whose first
   * camera is its frame and whose second lies at the unit distance.
   */
  readonly unknowns?: number | undefined;
}
