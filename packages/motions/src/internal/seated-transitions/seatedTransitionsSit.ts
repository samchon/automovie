import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSit,
} from "@automovie/interface";

import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { UPPER_BODY_YIELDS } from "../entry-support/UPPER_BODY_YIELDS";
import { prepareSeatTransition } from "./prepareSeatTransition";

/**
 * Lowers the performer onto a chair, bench or stool and holds the seat.
 */
export function seatedTransitionsSit(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSit.IParams>,
): ReturnType<typeof prepareSeatTransition> {
  return prepareSeatTransition(context, context.params, {
    get interrupts(): ReturnType<typeof defineHumanCuts> {
      return defineHumanCuts({
        rows: [
          {
            target: "stand",
            window: { start: 0, end: "commit" },
            blend: "deliberate",
          },
          {
            target: "rise",
            window: { start: "seatContact", end: 1 },
            blend: "deliberate",
          },
          { target: "shift", window: { start: "seated", end: 1 } },
          { target: "any", window: { start: "seated", end: 1 } },
        ],
      });
    },
    yields: UPPER_BODY_YIELDS,
  });
}
