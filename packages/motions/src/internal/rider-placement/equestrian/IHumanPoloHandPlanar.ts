/**
 * The working point in a swing's plane against the arm's line.
 */
export interface IHumanPoloHandPlanar {
  /**
   * From the shoulder along the arm's line, metres.
   */
  outward: number;

  /**
   * Across the arm's line along its way round, metres; negative behind it.
   */
  sideways: number;
}
