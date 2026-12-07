import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

/**
 * The prop a hand holds at the entry.
 */
export function heldIn(
  { holds }: Pick<IAutoMovieMotionHumanActionContext["entry"], "holds">,
  side: AutoMovieHumanSide,
): string | undefined {
  return side === "left" ? holds.left : holds.right;
}
