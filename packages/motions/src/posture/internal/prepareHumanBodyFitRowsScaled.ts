import type { IAutoMovieMotionHumanJacobian } from "@automovie/interface";

import { HUMAN_BODY_FIT_MM } from "./HUMAN_BODY_FIT_MM";
import type { IHumanBodyFitRowsStep } from "./IHumanBodyFitRowsStep";

/*
 * A slope in millimetres per solved unit from a reading's rate per a variable's
 * own unit.
 * Parameter fixed: The variables' units.
 * Returns: The reader of the slopes from a step's motions and the rate.
 */
export function prepareHumanBodyFitRowsScaled({
  units,
}: Pick<IHumanBodyFitRowsStep, "units">): (
  motions: IHumanBodyFitRowsStep["motions"],
  rate: (m: IAutoMovieMotionHumanJacobian.IMotion) => number,
) => number[] {
  return (
    motions: IHumanBodyFitRowsStep["motions"],
    rate: (m: IAutoMovieMotionHumanJacobian.IMotion) => number,
  ): number[] =>
    motions.map(
      (m: IAutoMovieMotionHumanJacobian.IMotion, i: number): number =>
        rate(m) * units[i]! * HUMAN_BODY_FIT_MM,
    );
}
