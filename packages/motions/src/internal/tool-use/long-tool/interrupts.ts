import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

/**
 * Work stops at the recovery.
 */
export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
  any: [
    { window: { start: "recover", end: 1 }, kind: "inertialize", entry: 0 },
  ],
};
