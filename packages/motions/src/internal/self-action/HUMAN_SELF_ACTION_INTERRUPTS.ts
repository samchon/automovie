import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

/**
 * Cancel table.
 */
export const HUMAN_SELF_ACTION_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "stand", window: "fromRelax", blend: "smooth" },
      { target: "touch", window: "fromRelax", blend: "smooth" },
      { target: "gesture", window: "fromRelax", blend: "smooth" },
      { target: "walk", window: "fromRelax", blend: "smooth" },
      { target: "flinch", window: "anytime", blend: "reflex" },
    ],
  });
