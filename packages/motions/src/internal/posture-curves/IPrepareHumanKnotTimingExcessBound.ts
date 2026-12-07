/**
 * A coordinate's bounds over an interval: the factors of the path's
 * acceleration and squared velocity.
 */
export interface IPrepareHumanKnotTimingExcessBound {
  snap: number;
  jerk: number;
  speed: number;
  cross: number;
}
