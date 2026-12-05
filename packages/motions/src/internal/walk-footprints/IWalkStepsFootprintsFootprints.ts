import { type IWalkStepFootStep } from "../walk-step-schedule/IWalkStepFootStep";
import type { IWalkStepsFootprintsHeading } from "./IWalkStepsFootprintsHeading";

/** The footfalls and the pelvis's heading knots. */
export interface IWalkStepsFootprintsFootprints {
  /**
   * The footfalls.
   */
  steps: IWalkStepFootStep[];

  /**
   * The pelvis's heading knots.
   */
  knots: IWalkStepsFootprintsHeading[];

  /**
   * The heel strikes of a flight gait's footfalls taken in place, stepped
   * with a walking swing.
   */
  walked: number[];
}
