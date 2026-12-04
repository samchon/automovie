import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

/**
 * Cancel table: the leg is left once it starts back.
 */
export const HUMAN_LEG_TOUCH_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] = {
  any: [
    { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
  ],
};
