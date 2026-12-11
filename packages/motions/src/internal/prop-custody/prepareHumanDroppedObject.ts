import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanPhases,
} from "../../authoring";
import type {
  AutoMovieMotionHumanHousehold,
} from "../../daily/AutoMovieMotionHumanHousehold";
import { HOUSEHOLD_END_CUT } from "../household-placement/HOUSEHOLD_END_CUT";

/**
 * Release the held prop at the authored cue and relax the hand.
 *
 * @see https://openstax.org/books/university-physics-volume-1/pages/3-5-free-fall
 */
export function prepareHumanDroppedObject(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHousehold.IDropObject>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { prop, side, holdSeconds, openSeconds }: AutoMovieMotionHumanHousehold.IDropObject = context.params;
  const phases: IAutoMovieMotionHumanPhases<"start" | "hold" | "dropped" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "hold", length: holdSeconds, fixed: true, event: false },
        { name: "dropped", length: openSeconds, fixed: true },
      ],
    });
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanCustody.prepareLaunch(context, {
        phases,
        prop,
        sides: [side],
        time: "dropped",
        aim: { type: "inherit" },
      }),
      AutoMovieMotionHumanHand.shape(context, {
        phases,
        side,
        shape: "relaxed",
        start: "dropped",
      }),
    ],
    decisive: "dropped",
    interrupts: HOUSEHOLD_END_CUT,
  });
}
