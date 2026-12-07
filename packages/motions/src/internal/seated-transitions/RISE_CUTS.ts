import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/index";

/** Cuts out of a rise once standing, keeping the stance foot planted. */
export const RISE_CUTS: IAutoMovieMotionHumanPreparedCuts = AutoMovieMotionHumanCut.table(
  {
    rows: [
      {
        target: "stand",
        window: { start: "standing", end: 1 },
        keep: ["stanceFoot"],
      },
      {
        target: "walk",
        window: { start: "standing", end: 1 },
        keep: ["stanceFoot"],
      },
    ],
  },
);
