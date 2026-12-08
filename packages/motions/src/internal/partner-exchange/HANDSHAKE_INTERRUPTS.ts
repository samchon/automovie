import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

/**
 * Cancel table of every handshake outcome: withdrawn before the hands meet,
 * or ended once they start back. Every outcome publishes `ready` and `relax`,
 * a shake's `clasp` and `release` at the same instants.
 */
export const HANDSHAKE_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "stand",
        window: { start: 0, end: "ready" },
        blend: "deliberate",
      },
      {
        target: "stand",
        window: { start: "relax", end: 1 },
        blend: "deliberate",
      },
      {
        target: "walk",
        window: { start: "relax", end: 1 },
        blend: "deliberate",
      },
    ],
  });
