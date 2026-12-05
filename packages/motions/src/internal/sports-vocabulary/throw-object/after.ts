import type { IAutoMovieMotionHumanInterruptRow } from "@automovie/interface";
import { AutoMovieMotionHumanCut } from "../../../authoring/AutoMovieMotionHumanCut";

/**
 * The cut once the follow-through ends.
 */
export function after(): IAutoMovieMotionHumanInterruptRow {
  return {
    window: { start: "followThrough", end: 1 },
    kind: "inertialize",
    entry: 0,
    blend: AutoMovieMotionHumanCut.blend("deliberate"),
  };
}
