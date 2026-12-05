import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";
import { AutoMovieMotionHumanCut } from "../../authoring/index";

export const ANKLE_CROSS_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "rise", window: { start: "footDown", end: 1 } },
      { target: "crossAnkleOverKnee", window: { start: "footDown", end: 1 } },
    ],
  });
