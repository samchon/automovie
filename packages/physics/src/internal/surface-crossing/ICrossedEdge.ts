/** An edge of one surface that goes through the other one. */
export interface ICrossedEdge {
  /** Shares of the way from its lower to its higher vertex, in rising order. */
  readonly shares: number[];

  /**
   * How often it comes out in front of the other surface more than it goes in behind. At 0 both
   * of its ends lie on one side, and only the way between them is beyond.
   */
  turns: number;
}
