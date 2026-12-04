import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

/** Outgoing cuts from the stick stroke. */
export const STICK_BALL_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "stickBall", window: "fromStrokeEnd", blend: "quick" },
      { target: "stand", window: "fromStrokeEnd", blend: "smooth" },
    ],
  });
