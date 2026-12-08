/**
 * The resolution a correction is traced to: the caller's own.
 */
export interface IPrepareHumanPostureCorrectionRequirement {
  /**
   * The root's, metres.
   */
  root: number;
  /**
   * The heading's and each joint's, degrees.
   */
  angle: number;
  /**
   * The finest knot spacing, seconds: the grid the display reads on.
   */
  step: number;
}
