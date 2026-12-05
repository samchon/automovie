import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

/**
 * Cancel table: a contest is left once the hands part.
 */
export const ARM_WRESTLE_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] = {
  any: [
    { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
  ],
};
