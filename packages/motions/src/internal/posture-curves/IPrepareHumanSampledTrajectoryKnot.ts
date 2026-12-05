/**
 * One knot: its time and its exact value there.
 */
export interface IPrepareHumanSampledTrajectoryKnot {
  /**
   * The knot's time.
   */
  time: number;

  /**
   * The value there.
   */
  position: readonly number[];
}
