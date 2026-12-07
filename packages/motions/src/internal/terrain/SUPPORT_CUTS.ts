import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

/** The historical support sequence can yield to a stand throughout the act. */
export const SUPPORT_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [{ target: "stand", window: "anytime", blend: "deliberate" }],
  });
