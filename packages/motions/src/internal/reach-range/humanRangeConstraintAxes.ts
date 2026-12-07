import type {
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanLimits,
} from "@automovie/interface";

import { range } from "./human-range-constraint-axes/range";

/** Read the clinical axes from the admitted joint constraint. */
export function humanRangeConstraintAxes(
  constraint: IAutoMovieJointConstraint,
): IAutoMovieMotionHumanLimits.IJoint {
  return {
    flexion: range(constraint.flexion),
    abduction: range(constraint.abduction),
    twist: range(
      constraint.swingTwist === undefined || constraint.swingTwist === null
        ? constraint.twist
        : constraint.swingTwist.twist,
    ),
  };
}
