import type { IPrepareHumanAdaptiveKnotsPoint } from "./IPrepareHumanAdaptiveKnotsPoint";

/**
 * The knots, their evaluations and each sub-interval's status.
 */
export interface IPrepareHumanSeededKnotsKnots<T> {
  times: readonly number[];
  points: readonly IPrepareHumanAdaptiveKnotsPoint<T>[];
  status: readonly number[];
}
