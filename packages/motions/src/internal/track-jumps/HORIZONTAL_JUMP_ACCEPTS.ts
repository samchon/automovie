import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

/** Incoming run cuts admitted into the horizontal jump. */
export const HORIZONTAL_JUMP_ACCEPTS: IAutoMovieMotionHumanActionLaw["accepts"] = {
  run: [
    {
      window: { start: 0, end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: 0.15,
    },
  ],
};
