/** The crossed-support endpoint branch and its unscaled transport duration. */
export interface IHumanTouchCrossedSupportAttempt {
  /**
   * Whether the primary arm passes below and the second arm above.
   */
  assist: boolean;
  /**
   * The free transport time of the achieved wrist path, in seconds.
   */
  reach: number;
}
