import type { IPrepareHumanAdaptiveKnotsPoint } from "./IPrepareHumanAdaptiveKnotsPoint";

/**
 * A tested sub-interval's midpoint knot and the status of its halves.
 */
export interface IPrepareHumanSeededKnotsSplit<T> {
  /**
   * The midpoint.
   */
  time: number;

  /**
   * The evaluation there.
   */
  point: IPrepareHumanAdaptiveKnotsPoint<T>;

  /**
   * The sub-interval's status, one more where every criterion held there.
   */
  status: number;
}
