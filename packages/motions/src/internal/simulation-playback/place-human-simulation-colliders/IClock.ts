/**
 * A window's grid: its first film second, interval count and intervals per
 * second.
 */
export interface IClock {
  /**
   * First film second, step zero.
   */
  start: number;

  /**
   * Intervals in the window.
   */
  count: number;

  /**
   * Intervals per second.
   */
  rate: number;
}
