import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

/** State a phase's length for a named side, or for the side a rule picks. */
export function lastWithSide(
  side: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule,
  length: (side: AutoMovieHumanSide) => IAutoMovieMotionHumanPhases.Length,
): IAutoMovieMotionHumanPhases.Length {
  return typeof side === "string"
    ? length(side)
    : { type: "sided", by: side, left: length("left"), right: length("right") };
}
