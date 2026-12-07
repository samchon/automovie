import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

/**
 * Cancel table of every receive outcome: only at the end, where a transfer's
 * `taken` lies and an empty hand is back. The share holds for every outcome,
 * while `taken` is published by a transfer alone.
 */
export const RECEIVE_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "stand", window: { start: 1, end: 1 }, blend: "deliberate" },
      { target: "walk", window: { start: 1, end: 1 }, blend: "deliberate" },
    ],
  });
