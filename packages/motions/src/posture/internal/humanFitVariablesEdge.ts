import { humanFitVariablesUnit } from "./humanFitVariablesUnit";
import type { IAutoMovieMotionHumanJacobian } from "@automovie/interface";
import { humanFitVariablesReach } from "./humanFitVariablesReach";

/*
 * Whether a step, in solved units, reached the edge of its trust region.
 * Parameter variables: The variables.
 * Parameter moved: The step.
 * Parameter radius: The region's share of its widest.
 * Returns: Whether some variable moved to within a hundredth of its reach.
 */
export function humanFitVariablesEdge(
  variables: readonly IAutoMovieMotionHumanJacobian.IVariable[],
  moved: Float64Array,
  radius: number,
): boolean {
  return variables.some(
    (v: IAutoMovieMotionHumanJacobian.IVariable, i: number): boolean =>
      Math.abs(moved[i]! * humanFitVariablesUnit(v)) >= 0.99 * humanFitVariablesReach(v) * radius,
  );
}
