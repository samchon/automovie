import type {
  IAutoMovieMotionHumanHighFive,
  IAutoMovieMotionHumanRegistration,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanTouch } from "./AutoMovieMotionHumanTouch";

/**
 * The touch templates' rows: each template and what the grammar reads of it
 * before it prepares.
 */
export const AutoMovieMotionHumanTouchTable: {
  highFive: IAutoMovieMotionHumanRegistration<IAutoMovieMotionHumanHighFive.IParams>;
} = {
  highFive: {
    template: AutoMovieMotionHumanTouch.highFive,
    descriptor: {
      name: "highFive",
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [
          { target: "stand", window: "fromRelax", blend: "smooth" },
          { target: "touch", window: "fromRelax", blend: "smooth" },
          { target: "walk", window: "fromRelax", blend: "smooth" },
        ],
      }),
    },
  },
};
