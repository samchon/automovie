/*
 * One knot: its second and its exact value there.
 */
export interface IPrepareHumanSampledTrajectoryKnot {
  /*
   * The knot's second.
   */
  seconds: number;

  /*
   * The value there.
   */
  position: readonly number[];
}
