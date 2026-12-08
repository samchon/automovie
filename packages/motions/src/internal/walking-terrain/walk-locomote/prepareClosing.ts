import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanWalkSteps,
} from "@automovie/interface";

/**
 * Whether a foot's swing landing at a second lands in its closing stance.
 */
export function prepareClosing({
  left,
  right,
}: IAutoMovieMotionHumanWalkSteps.IPlan["lastLanding"]): (
  side: AutoMovieHumanSide,
  on: number,
) => boolean {
  return (side: AutoMovieHumanSide, on: number): boolean =>
    on === (side === "left" ? left : right);
}
