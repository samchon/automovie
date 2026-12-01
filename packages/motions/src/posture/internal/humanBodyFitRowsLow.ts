import type { IAutoMovieMotionHumanJacobian } from "@automovie/interface";
import { humanJacobianVelocityY } from "./humanJacobianVelocityY";
import type { IHumanBodyFitRowsStep } from "./IHumanBodyFitRowsStep";
import { humanBodyFitRowsScaled } from "./humanBodyFitRowsScaled";

/*
 * A support candidate's height's slope: its point's, riding its collider's
 * bone.
 */
export function humanBodyFitRowsLow(step: IHumanBodyFitRowsStep, c: number): number[] {
  return humanBodyFitRowsScaled(step, (m: IAutoMovieMotionHumanJacobian.IMotion): number =>
    humanJacobianVelocityY(
      m,
      step.at.owners[step.at.of[c]!]!,
      step.at.spots[c]!,
    ),
  );
}
