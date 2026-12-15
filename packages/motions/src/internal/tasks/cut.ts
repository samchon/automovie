import type { IAutoMovieMotionHumanInterruptRow } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";

/**
 * The hand lifts off and the body stands, walks or operates.
 */
export function cut(): IAutoMovieMotionHumanInterruptRow {
  return {
    window: { start: "relax", end: 1 },
    kind: "inertialize",
    entry: 0,
    blend: AutoMovieMotionHumanCut.blend("deliberate"),
  };
}
