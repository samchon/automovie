import type { IAutoMovieMotionHumanJacobian } from "@automovie/interface";
import { prepareHumanJacobianVelocityY } from "./prepareHumanJacobianVelocityY";
import type { IHumanBodyFitRowsStep } from "./IHumanBodyFitRowsStep";
import { prepareHumanBodyFitRowsScaled } from "./prepareHumanBodyFitRowsScaled";

/*
 * A support candidate's height's slope: its point's, riding its collider's
 * bone.
 * Parameter fixed: The variables' units.
 * Returns: The reader of the slope from a step and the candidate.
 */
export function prepareHumanBodyFitRowsLow(
  fixed: Pick<IHumanBodyFitRowsStep, "units">,
): (
  step: Pick<IHumanBodyFitRowsStep, "at" | "motions">,
  c: number,
) => number[] {
  const scaled: ReturnType<typeof prepareHumanBodyFitRowsScaled> =
    prepareHumanBodyFitRowsScaled(fixed);
  return (
    { at, motions }: Pick<IHumanBodyFitRowsStep, "at" | "motions">,
    c: number,
  ): number[] => {
    const owner: (typeof at.owners)[number] = at.owners[at.of[c]!]!;
    const spot: (typeof at.spots)[number] = at.spots[c]!;
    return scaled(
      motions,
      (m: IAutoMovieMotionHumanJacobian.IMotion): number =>
        prepareHumanJacobianVelocityY(m.moves, owner)(m, spot),
    );
  };
}
