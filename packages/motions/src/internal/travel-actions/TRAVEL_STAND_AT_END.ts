import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

/** The interrupt that keeps the settled travel pose when standing follows. */
export const TRAVEL_STAND_AT_END: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [{ target: "stand", window: { start: 1, end: 1 }, blend: 0 }],
  });
