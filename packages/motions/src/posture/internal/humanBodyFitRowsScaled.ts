import type { IAutoMovieMotionHumanJacobian } from "@automovie/interface";
import type { IHumanBodyFitRowsStep } from "./IHumanBodyFitRowsStep";
import { HUMAN_BODY_FIT_MM } from "./HUMAN_BODY_FIT_MM";

/*
 * A slope in millimetres per solved unit from a reading's rate per a variable's
 * own unit.
 */
export function humanBodyFitRowsScaled(
  step: IHumanBodyFitRowsStep,
  rate: (m: IAutoMovieMotionHumanJacobian.IMotion) => number,
): number[] {
  return step.motions.map(
    (m: IAutoMovieMotionHumanJacobian.IMotion, i: number): number =>
      rate(m) * step.units[i]! * HUMAN_BODY_FIT_MM,
  );
}
