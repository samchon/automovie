import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

/**
 * A subsequent action can cut at the last heel return.
 */
export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
  rise: [
    { window: { start: "heelDown", end: 1 }, kind: "inertialize", entry: 0 },
  ],
  seatedHeelBounce: [
    { window: { start: "heelDown", end: 1 }, kind: "inertialize", entry: 0 },
  ],
};
