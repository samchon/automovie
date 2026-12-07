import type { IWalkStepsFootprintsHeading } from "./IWalkStepsFootprintsHeading";

/**
 * The heading curve between two knots: its length in seconds and its rates at
 * both ends, degrees per second.
 */
export interface IWalkTurnSpan {
  /**
   * The knot the span starts at.
   */
  start: IWalkStepsFootprintsHeading;

  /**
   * The knot the span ends at.
   */
  end: IWalkStepsFootprintsHeading;

  /**
   * The span's length, seconds.
   */
  length: number;

  /**
   * The heading's rate at the start, degrees per second.
   */
  startRate: number;

  /**
   * The heading's rate at the end, degrees per second.
   */
  endRate: number;
}
