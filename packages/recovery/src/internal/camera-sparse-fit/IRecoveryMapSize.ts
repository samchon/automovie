/** Counts that decide how large the matrices of a joint fit are. */
export interface IRecoveryMapSize {
  /** Registered cameras, at least two. */
  readonly cameras: number;

  /** Landmarks of the map. */
  readonly landmarks: number;

  /** Observations of all landmarks together. */
  readonly observations: number;
}
