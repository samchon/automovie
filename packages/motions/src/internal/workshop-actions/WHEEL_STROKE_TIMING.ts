import type { IAutoMovieMotionHumanSequenceTiming } from "@automovie/interface";

import type { FastenerTurnPhase } from "./FastenerTurnPhase";

/** Reach the hinge, turn it and return, each for its authored seconds. */
export const WHEEL_STROKE_TIMING: IAutoMovieMotionHumanSequenceTiming<FastenerTurnPhase> = {
  type: "sequence",
  props: {
    phases: [
      {
        name: "approach",
        length: { type: "parameter", name: "approachSeconds" },
        fixed: true,
        event: false,
      },
      {
        name: "engaged",
        length: { type: "parameter", name: "strokeSeconds" },
        fixed: true,
      },
      {
        name: "turned",
        length: { type: "parameter", name: "returnSeconds" },
        fixed: true,
      },
      { name: "returned", length: 0, fixed: true },
    ],
  },
};
