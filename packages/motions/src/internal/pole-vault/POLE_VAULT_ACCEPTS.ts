import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

/** The run cut admitted into a vault. */
export const POLE_VAULT_ACCEPTS: IAutoMovieMotionHumanActionLaw["accepts"] = {
  run: [
    {
      window: { start: 0, end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: 0.15,
    },
  ],
};
