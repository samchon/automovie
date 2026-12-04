import type { PrepareHumanAdaptiveKnotsTolerance } from "../../internal/posture-curves/PrepareHumanAdaptiveKnotsTolerance";

/*
 * What a sampled trajectory is prepared from.
 */
export interface IPrepareHumanSampledTrajectoryProps {
  /*
   * The interval's start.
   */
  start: number;

  /*
   * Its end.
   */
  end: number;

  /*
   * The times a contact changes at while the value runs on, each a knot the
   * trajectory passes without stopping; none when absent.
   */
  marks?: readonly number[];

  /*
   * The times the value's own rule changes at, each a knot the trajectory is
   * split at, at rest on both sides; none when absent.
   */
  breaks?: readonly number[];

  /*
   * The exact value at `t`, one number per component; each call is a knot.
   * Parameter t: The time.
   * Returns: The value.
   */
  sample(t: number): readonly number[];

  /*
   * The acceptance tolerance, the call site's own requirement.
   */
  tolerance: PrepareHumanAdaptiveKnotsTolerance;

  /*
   * The finest spacing a stretch is knotted at, in `t` (`limit`): the site's
   * own resolution, or the grid the display reads the value on, so a rule
   * that never meets the tolerance (a step inside a stretch) stops there.
   */
  step: number;
}
