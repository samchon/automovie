/** Address of a closed source loop from which the shape is followed to its end. */
export interface IAutoMovieRecoveryTerminalSeed {
  /** Original requested signed section coordinate in millimetres. */
  coordinateMm: number;

  /** Zero-based position of the selected closed loop at that station. */
  loopIndex: number;

  /**
   * Whether the shape is followed toward higher or lower coordinates.
   *
   * @default "increasing"
   */
  direction?: "increasing" | "decreasing";
}
