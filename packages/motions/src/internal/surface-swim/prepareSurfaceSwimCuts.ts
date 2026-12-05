import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

/** Prepare a cut into the next swim from the preceding bout's relax cue. */
export function prepareSurfaceSwimCuts(): IAutoMovieMotionHumanActionLaw["interrupts"] {
  return AutoMovieMotionHumanCut.table({
    rows: [{ target: "swim", window: "fromRelax", blend: "smooth" }],
  });
}
