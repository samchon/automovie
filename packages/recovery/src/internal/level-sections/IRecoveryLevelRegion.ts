/** One flat piece between two cuts of a height. */
export interface IRecoveryLevelRegion {
  /** Its outer border, counterclockwise as seen from above. */
  outer: number[];

  /** Borders of its holes. */
  holes: number[][];

  /** Whether the piece looks up, with the material below it. */
  upward: boolean;
}
