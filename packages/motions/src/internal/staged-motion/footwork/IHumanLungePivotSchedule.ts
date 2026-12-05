import type { IHumanLungePivotStep } from "./IHumanLungePivotStep";

/**
 * The steps of one action.
 */
export interface IHumanLungePivotSchedule {
  /**
   * The steps, in time order, never overlapping.
   */
  steps: readonly IHumanLungePivotStep[];

  /**
   * Seconds one foot's swing takes; a step is two.
   */
  swing: number;

  /**
   * The feet's heading at the start, degrees.
   */
  heading: number;
}
