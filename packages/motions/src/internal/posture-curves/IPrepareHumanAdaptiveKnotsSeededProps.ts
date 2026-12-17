import type { IPrepareHumanAdaptiveKnotsPoint } from "./IPrepareHumanAdaptiveKnotsPoint";
import type { IPrepareHumanAdaptiveKnotsProps } from "./IPrepareHumanAdaptiveKnotsProps";

/**
 * What seeded knots are placed for (`seeded`).
 */
export interface IPrepareHumanAdaptiveKnotsSeededProps<
  T,
> extends Omit<IPrepareHumanAdaptiveKnotsProps, "evaluate"> {
  /**
   * The function at a time, seeded from the knot before it.
   * Parameter t: The time.
   * Parameter near: The knot the evaluation continues; none for the first.
   * Returns: The evaluation.
   */
  evaluate(
    t: number,
    near: IPrepareHumanAdaptiveKnotsPoint<T> | undefined,
  ): IPrepareHumanAdaptiveKnotsPoint<T>;

  /**
   * The caller's own condition on a tested midpoint, besides the paper's.
   * Parameter middle: The midpoint's evaluation.
   * Parameter left: The sub-interval's first knot.
   * Parameter right: Its last.
   * Parameter guess: The trajectory's values there before the midpoint is a
   * knot, the interpolant the paper's first criterion reads.
   * Returns: Whether the sub-interval may converge.
   */
  accept?(
    middle: IPrepareHumanAdaptiveKnotsPoint<T>,
    left: IPrepareHumanAdaptiveKnotsPoint<T>,
    right: IPrepareHumanAdaptiveKnotsPoint<T>,
    guess: readonly number[],
  ): boolean;
}
