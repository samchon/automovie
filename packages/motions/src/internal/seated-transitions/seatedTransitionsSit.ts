import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSit,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanPhases,
} from "../../authoring/index";
import { UPPER_BODY_YIELDS } from "../entry-support/UPPER_BODY_YIELDS";

/**
 * Lowers the performer onto a chair, bench or stool and holds the seat.
 */
export function seatedTransitionsSit(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSit.IParams>,
): IAutoMovieMotionHumanPrepared {
  const seating: IAutoMovieMotionHumanBase.IPreparedSeating =
    AutoMovieMotionHumanBase.prepareSeating(context, context.params);
  const phases: IAutoMovieMotionHumanPhases<"sit" | "start" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "sit", length: seating.end, fixed: true, event: false }],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: seating.part,
    parts: [],
    yields: UPPER_BODY_YIELDS,
    interrupts: AutoMovieMotionHumanCut.table({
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
    }),
    ...(seating.decisive === undefined ? {} : { decisive: seating.decisive }),
  });
}
