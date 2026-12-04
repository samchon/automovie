import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

/** Choose the prescribed tool hand or the sole left holder, with right as the default. */
export function selectHeldToolHand(
  holds: IAutoMovieMotionHumanActionContext["entry"]["holds"],
  subject: string,
  prescribed: AutoMovieHumanSide | undefined,
): AutoMovieHumanSide {
  return prescribed ??
    (holds.left === subject && holds.right !== subject ? "left" : "right");
}
