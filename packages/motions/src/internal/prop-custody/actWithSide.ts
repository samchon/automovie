import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

/** State an operation for a named side, or for the side a rule picks. */
export function actWithSide<Instant extends string>(
  side: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule,
  act: (side: AutoMovieHumanSide) => IAutoMovieMotionHumanOperand<Instant>,
): IAutoMovieMotionHumanOperand<Instant> {
  return typeof side === "string"
    ? act(side)
    : { type: "sided", by: side, left: act("left"), right: act("right") };
}
