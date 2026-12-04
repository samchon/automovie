import type {
  IAutoMovieAngleRange,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanLimits,
} from "@automovie/interface";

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

/** Report a missing clinical axis as locked at zero degrees. */
function range(
  interval: IAutoMovieAngleRange | null,
): IAutoMovieMotionHumanLimits.IRange {
  return interval === null
    ? { minimum: 0, maximum: 0 }
    : { minimum: interval.min, maximum: interval.max };
}
