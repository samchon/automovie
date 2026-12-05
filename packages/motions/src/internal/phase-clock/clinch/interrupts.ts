import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";
import { AutoMovieMotionHumanCut } from "../../../authoring/AutoMovieMotionHumanCut";

/**
 * Cancel table: a clinch goes into a knee or lets go at any time.
 */
export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
  knee: [
    {
      window: { start: "ready", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: 0.15,
    },
  ],
  stand: [
    {
      window: { start: 0, end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: AutoMovieMotionHumanCut.blend("deliberate"),
    },
  ],
};
