/** One saved station's physical height and cut side in an open continuation. */
export interface IAutoMovieRecoveryOpenContinuationStation {
  /** Saved report coordinate in millimetres. */
  coordinateMm: number;

  /** Physical height the saved report was cut at, in millimetres. */
  heightMm: number;

  /** Side of the level that supplied this station, or null without a level mapping. */
  side: "below" | "above" | null;
}
