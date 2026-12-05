import type { IClimbStairsPrintsMove } from "./IClimbStairsPrintsMove";
import type { IClimbStairsPrintsPrint } from "./IClimbStairsPrintsPrint";

/**
 * A footprint and the step that set it, none for the entry.
 */
export interface IClimbStairsPrintsEntry {
  /**
   * The footprint.
   */
  print: IClimbStairsPrintsPrint;

  /**
   * The step.
   */
  move?: IClimbStairsPrintsMove;
}
