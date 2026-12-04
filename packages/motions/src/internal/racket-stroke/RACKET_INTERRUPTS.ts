import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

/** The outgoing cuts of a racket position. */
export const RACKET_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "stand", window: "fromRelax", blend: "smooth" },
      { target: "racket", window: "fromStrokeEnd", blend: "quick" },
      { target: "walk", window: "fromRelax", blend: "smooth" },
      { target: "run", window: "fromRelax", blend: "smooth" },
    ],
  });
