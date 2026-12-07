import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/index";

/** Cuts an ankle cross accepts from a sit once seated. */
export const ANKLE_CROSS_ACCEPTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [{ target: "sit", window: { start: "seated", end: 1 } }],
  });
