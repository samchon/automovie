/**
 * The time law of a lift the arm carries alone.
 */
export interface IPaced {
  /**
   * How long the lift takes, seconds.
   *
   * @minimum 0
   */
  rise: number;

  /**
   * The share of the lift the wrist has risen by at a share of its time, each
   * from 0 to 1.
   */
  progress: (ratio: number) => number;
}
