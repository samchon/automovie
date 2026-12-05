import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

/** Incoming run cut admitted into a high jump. */
export const HIGH_JUMP_ACCEPTS: IAutoMovieMotionHumanActionLaw["accepts"] = {
  run: [
    {
      window: { start: 0, end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: 0.15,
    },
  ],
};
