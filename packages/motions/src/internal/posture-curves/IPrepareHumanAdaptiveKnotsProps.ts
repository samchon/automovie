import type { PrepareHumanAdaptiveKnotsTolerance } from "./PrepareHumanAdaptiveKnotsTolerance";

/**
 * What the knots are placed for.
 */
export interface IPrepareHumanAdaptiveKnotsProps {
  /**
   * The interval's first time.
   */
  start: number;

  /**
   * The interval's last time, after `start`.
   */
  end: number;

  /**
   * The function at a time: one value per component, the same count at every
   * time. Each call is a knot.
   * Parameter t: The time.
   * Returns: The values.
   */
  evaluate(t: number): readonly number[];

  /**
   * The acceptance tolerance, from the call site's own requirement.
   */
  tolerance: PrepareHumanAdaptiveKnotsTolerance;

  /**
   * Event times inside the interpolation interval, included in the first
   * grid.
   */
  requiredTimes?: readonly number[];

  /** Combine roundoff copies of generated times. Never enable for authored events. */
  generatedTimes?: boolean;

  /**
   * Refinement passes (`refine`); one when absent, as the paper advises.
   */
  refine?: number;

  /**
   * The standard deviations past the mean width that reset a sub-interval in
   * refinement (`refine_ns`); one when absent, as the paper advises.
   */
  deviations?: number;

  /**
   * The most knots (`max_nodes`); unbounded when absent.
   */
  maxKnots?: number;

  /**
   * The narrowest sub-interval a split may make, in the time's units: a
   * sub-interval whose halves would be narrower is left converged, unsplit.
   * A reading that jumps inside a sub-interval meets no tolerance at any
   * width, so without it the halving around the jump goes on to binary64's
   * resolution of the time; none when absent.
   */
  finest?: number;

  /**
   * The only instants the function may be read at, ascending (a frame grid
   * whose readings other work shares): each first knot is the instant
   * nearest its uniform place, and each tested point the instant nearest its
   * sub-interval's middle strictly inside it; a sub-interval with no instant
   * inside is converged, unsplit. Every time may be read when absent.
   */
  instants?: readonly number[];
}
