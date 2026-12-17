import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPickUp,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { HUMAN_HOLD_FAILURES } from "../human-refusal-diagnostics/HUMAN_HOLD_FAILURES";
import { PICKUP_CUTS } from "./PICKUP_CUTS";
import { compilePickUpAction } from "./compilePickUpAction";

/** Prepare the displayed pickup with its custody and interruption rules. */
export function preparePickUpAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const result = compilePickUpAction(context, { interrupts: PICKUP_CUTS });
  if (!result.success) {
    const { prop, hand } = context.params;
    const side = AutoMovieMotionHumanDominance.hand(context, hand);
    for (const error of result.errors)
      HUMAN_HOLD_FAILURES.set(error, { role: "acquire", prop, side });
  }
  return result;
}
