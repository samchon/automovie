import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/index";

/** The trail foot must land before either standing or walking can take over. */
export const STEP_OVER_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "stand", window: { start: "trailContact", end: 1 } },
      {
        target: "walk",
        window: { start: "trailContact", end: 1 },
        blend: "deliberate",
      },
    ],
  });
