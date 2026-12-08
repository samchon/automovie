import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

import {
  AutoMovieMotionHumanCut,
} from "../../../authoring/AutoMovieMotionHumanCut";

export const SHIFT_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "rise",
        window: { start: "seatContact", end: 1 },
        blend: "deliberate",
      },
      { target: "shift", window: { start: "seatContact", end: 1 } },
    ],
  });
