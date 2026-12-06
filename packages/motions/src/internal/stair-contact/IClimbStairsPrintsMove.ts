import type { IClimbStairsPrintsStep } from "./IClimbStairsPrintsStep";

/**
 * A step of the schedule over its swing.
 */
export interface IClimbStairsPrintsMove extends IClimbStairsPrintsStep {
  /**
   * Its toe-off, seconds.
   */
  start: number;

  /**
   * Its tread contact, seconds.
   */
  end: number;
}
