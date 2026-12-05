import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

/** The outgoing cut from a completed high jump. */
export const HIGH_JUMP_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [{ target: "rise", window: "fromRelax", blend: "smooth" }],
  });
