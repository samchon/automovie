import type { IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { defineHumanCuts } from "../action-cuts/defineHumanCuts";

/** Dressing follows on from a sit once seated, or from a pick-up once lifted. */
export const WARDROBE_ENTRY_CUTS: IAutoMovieMotionHumanPrepared["accepts"] =
  defineHumanCuts({
    rows: [
      { target: "sit", window: { start: "seated", end: 1 } },
      {
        target: "pickUp",
        window: { start: "lifted", end: 1 },
        keep: ["grip"],
      },
    ],
  });
