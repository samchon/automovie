import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

/**
 * Cancel table: from the end, into standing, walking or another exercise.
 */
export const WORKOUT_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "stand", window: "fromRelax", blend: "smooth" },
      { target: "workout", window: "fromRelax", blend: "smooth" },
      { target: "walk", window: "fromRelax", blend: "smooth" },
    ],
  });
