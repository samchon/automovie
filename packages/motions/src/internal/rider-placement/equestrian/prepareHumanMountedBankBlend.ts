import type { IAutoMovieMotionHumanMounted } from "@automovie/interface";
import type { IHumanMountedBankPhase } from "./IHumanMountedBankPhase";

/**
 * A per-seat quantity blended from the previous figure's to the current one's
 * by the transfer's share, 0 before the first.
 */
export function prepareHumanMountedBankBlend(
  figures: readonly IAutoMovieMotionHumanMounted.IFigure[],
  pick: (seat: IAutoMovieMotionHumanMounted.Seat) => number,
): (phase: IHumanMountedBankPhase) => number {
  const picked: number[] = figures.map(
    (figure: IAutoMovieMotionHumanMounted.IFigure): number =>
      pick(figure.seat),
  );
  const at = (i: number): number => (i < 0 ? 0 : picked[i]!);
  return (phase: IHumanMountedBankPhase): number =>
    at(phase.index - 1) +
    (at(phase.index) - at(phase.index - 1)) * phase.ratio;
}
