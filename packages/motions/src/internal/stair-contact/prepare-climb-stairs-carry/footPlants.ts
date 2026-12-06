import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

/**
 * A foot's plant windows, in order.
 */
export function footPlants(
  contacts: readonly IAutoMovieMotionHumanContactWindow[],
  part: IAutoMovieMotionHumanContactWindow["part"],
): IAutoMovieMotionHumanContactWindow[] {
  return contacts
    .filter(
      (w: IAutoMovieMotionHumanContactWindow): boolean =>
        w.part === part && w.kind === "plant",
    )
    .sort(
      (
        a: IAutoMovieMotionHumanContactWindow,
        b: IAutoMovieMotionHumanContactWindow,
      ): number => a.start - b.start,
    );
}
