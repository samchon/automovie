import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

/** Keep the final stance across a cut to the next action on foot. */
export const MEDIUM_WALK_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: ["stand", "walk", "mediumWalk"].map(
      (target) => ({
        target,
        window: { start: "arrived", end: 1 },
        keep: ["stanceFoot"],
      }) as const,
    ),
  });
