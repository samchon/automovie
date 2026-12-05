/**
 * Each knot's arrival second given: a knot's hold runs from its arrival, so
 * each arrival is later than the hold before it ends.
 */
export interface IPrepareHumanKnotTrajectoryFixed {
  /**
   * The kind.
   */
  kind: "fixed";

  /**
   * Each knot's arrival, seconds on the caller's clock, ascending.
   */
  times: readonly number[];
}
