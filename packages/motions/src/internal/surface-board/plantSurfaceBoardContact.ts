import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

/**
 * A declared support interval on the board or on the world floor.
 */
export function plantSurfaceBoardContact(
  part: IAutoMovieMotionHumanContactWindow["part"],
  start: number,
  end: number,
  support: IAutoMovieMotionHumanContactWindow.ISupport,
  kind: IAutoMovieMotionHumanContactWindow["kind"] = "plant",
): IAutoMovieMotionHumanContactWindow {
  return { part, start, end, support, kind };
}
