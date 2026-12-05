import type { IAutoMovieMotionHumanMounted } from "@automovie/interface";
import type { IHumanMountedStirrupsProfile } from "./IHumanMountedStirrupsProfile";
import { humanMountedStirrupsFree } from "./humanMountedStirrupsFree";
import { humanMountedStirrupsProfile } from "./humanMountedStirrupsProfile";

/**
 * A profile quantity blended over a mounted clock's phase: the previous
 * figure's to the current one's by the transfer's share, 0 for a seated
 * figure or before the first.
 * Parameter figures: The figures.
 * Parameter pick: The quantity read from a profile.
 * Returns: A reader of the current figure's index and how far its transfer
 * has gone (a ratio), giving the blended quantity.
 */
export function prepareHumanMountedStirrupsBlend(
  figures: readonly IAutoMovieMotionHumanMounted.IFigure[],
  pick: (profile: IHumanMountedStirrupsProfile) => number,
): (index: number, ratio: number) => number {
  const picked: number[] = figures.map(
    (figure: IAutoMovieMotionHumanMounted.IFigure): number =>
      humanMountedStirrupsFree(figure.seat) ? pick(humanMountedStirrupsProfile(figure.seat)) : 0,
  );
  const at = (i: number): number => (i < 0 ? 0 : picked[i]!);
  return (index: number, ratio: number): number =>
    at(index - 1) + (at(index) - at(index - 1)) * ratio;
}
