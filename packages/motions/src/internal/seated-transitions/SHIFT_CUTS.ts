import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";
import { AutoMovieMotionHumanCut } from "../../authoring/index";

export const SHIFT_CUTS: IAutoMovieMotionHumanPreparedCuts = AutoMovieMotionHumanCut.table(
  {
    rows: [
      { target: "rise", window: { start: "seatContact", end: 1 } },
      { target: "shift", window: { start: "seatContact", end: 1 } },
    ],
  },
);
