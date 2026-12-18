import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartSided,
} from "@automovie/interface";

/** State an operation for the named hand, or for whichever hand holds the prop. */
export function actWithHolder<Instant extends string>(
  prop: string,
  hand: AutoMovieHumanSide | undefined,
  act: (side: AutoMovieHumanSide) => IAutoMovieMotionHumanOperand<Instant>,
): IAutoMovieMotionHumanOperand<Instant> | IAutoMovieMotionHumanPartSided<Instant> {
  return hand === undefined
    ? {
        type: "sided",
        by: { type: "holder", prop },
        left: act("left"),
        right: act("right"),
      }
    : act(hand);
}
