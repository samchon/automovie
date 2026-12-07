import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

/** Allow standing and walking once the placing hand opens. */
export const PUT_DOWN_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "stand",
        window: { start: "release", end: 1 },
        blend: "deliberate",
      },
      {
        target: "walk",
        window: { start: "release", end: 1 },
        blend: "deliberate",
      },
    ],
  });
