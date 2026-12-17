import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanPhases,
  type AutoMovieMotionHumanAuthoring,
} from "../../primitives/human/authoring";
import type {
  AutoMovieMotionHumanHousehold,
} from "../../templates/everyday/household/AutoMovieMotionHumanHousehold";
import { HOUSEHOLD_END_CUT } from "../household-placement/HOUSEHOLD_END_CUT";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareDroppedObjectRelease } from "./prepareDroppedObjectRelease";

/**
 * Release the held prop at the authored cue and relax the hand.
 *
 * @see https://openstax.org/books/university-physics-volume-1/pages/3-5-free-fall
 */
export function prepareHumanDroppedObject(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHousehold.IDropObject>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { prop, side, holdSeconds, openSeconds }: AutoMovieMotionHumanHousehold.IDropObject = context.params;
  const clock: IAutoMovieResult<IAutoMovieMotionHumanPhases<"start" | "hold" | "dropped" | "end">, IAutoMovieMotionError, null> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "hold", length: holdSeconds, fixed: true, event: false },
        { name: "dropped", length: openSeconds, fixed: true },
      ],
    });
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<"start" | "hold" | "dropped" | "end"> = clock.value;
  return withContactWarnings(
    prepareDroppedObjectRelease(context, {
      clocks: [phases],
      interrupts: HOUSEHOLD_END_CUT,
      operands: [
        {
          type: "custodyLaunch",
          props: {
            prop,
            sides: [side],
            time: "dropped",
            aim: { type: "inherit" },
          },
        },
        {
          type: "handShape",
          props: { side, shape: "relaxed", start: "dropped" },
        },
      ],
    }),
    clock,
  );
}
