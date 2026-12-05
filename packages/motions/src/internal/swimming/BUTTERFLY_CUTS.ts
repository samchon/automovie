import type { IAutoMovieMotionHumanPrepared } from "@automovie/interface";
import { AutoMovieMotionHumanCut } from "../../authoring/index";

/** Switch surface techniques after the completed stroke. */
export const BUTTERFLY_CUTS: IAutoMovieMotionHumanPrepared["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [{ target: "swim", window: "fromRelax", blend: "smooth" }],
  });
