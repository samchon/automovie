/**
 * Fixed-interval scalar readers with the clock's existing rules.
 */
export interface IMotionIntervalPrepared {
  /**
   * Uniform ratio at action-local seconds over this fixed interval.
   */
  linear(t: number): number;

  /**
   * Flash and Hogan minimum-jerk ratio at action-local seconds.
   */
  progress(t: number): number;
}
