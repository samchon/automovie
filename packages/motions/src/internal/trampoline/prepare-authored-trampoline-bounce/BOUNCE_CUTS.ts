import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../../authoring/AutoMovieMotionHumanCut";

export const BOUNCE_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "stand",
        window: "fromRelax",
        keep: ["stanceFoot"],
        blend: "smooth",
      },
      {
        target: "trampolineBounce",
        window: "fromRelax",
        keep: ["stanceFoot"],
        blend: "smooth",
      },
    ],
  });
