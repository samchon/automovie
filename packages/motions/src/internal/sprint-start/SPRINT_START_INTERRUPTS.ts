import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

/** Allow a reflex cut into running or a smooth cut into standing from relax. */
export const SPRINT_START_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "run", window: "fromRelax", blend: "reflex" },
      { target: "stand", window: "fromRelax", blend: "smooth" },
    ],
  });
