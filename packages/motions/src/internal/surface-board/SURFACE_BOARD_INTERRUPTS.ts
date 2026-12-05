import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

/**
 * Hand subsequent actions a settled stance after the board transfer.
 */
export const SURFACE_BOARD_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] = {
  any: [{ window: { start: 1, end: 1 }, kind: "inertialize", entry: 0 }],
};
