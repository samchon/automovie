import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

/**
 * Cancel table.
 */
export const PUT_DOWN_LEGACY_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] = {
  stand: [
    {
      window: { start: "release", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: AutoMovieMotionHumanCut.blend("deliberate"),
    },
  ],
  walk: [
    {
      window: { start: "release", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: AutoMovieMotionHumanCut.blend("deliberate"),
    },
  ],
};
