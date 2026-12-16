import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPickUp,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { PICKUP_CUTS } from "./PICKUP_CUTS";
import { compilePickUpAction } from "./compilePickUpAction";

/** Prepare the displayed pickup with its custody and interruption rules. */
export function preparePickUpAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  return compilePickUpAction(context, { interrupts: PICKUP_CUTS });
}
