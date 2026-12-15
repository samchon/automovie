import type { IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";

// Holding a rest place has no stroke, so it can be cut anywhere.
export const INTERRUPTS: IAutoMovieMotionHumanPrepared["interrupts"] = {
  stand: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
  walk: [
    {
      window: { start: 0, end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: AutoMovieMotionHumanCut.blend("deliberate"),
    },
  ],
  look: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
  gesture: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
  rest: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
};
