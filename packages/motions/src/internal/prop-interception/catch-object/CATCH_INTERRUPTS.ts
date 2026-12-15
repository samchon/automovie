import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";

/**
 * Cancel table: a secured catch is thrown back, stood with, or walked with.
 */
export const CATCH_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] = {
  ballSport: [
    {
      window: { start: "secured", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: 0.2,
    },
  ],
  throwObject: [
    {
      window: { start: "secured", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: 0.2,
    },
  ],
  stand: [
    {
      window: { start: "secured", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: AutoMovieMotionHumanCut.blend("deliberate"),
    },
  ],
  walk: [
    {
      window: { start: "secured", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: AutoMovieMotionHumanCut.blend("deliberate"),
    },
  ],
};
