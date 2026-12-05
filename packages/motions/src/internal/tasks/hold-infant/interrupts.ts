import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

/**
 * The hold may be left at its end.
 */
export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
  any: [
    { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
  ],
};
