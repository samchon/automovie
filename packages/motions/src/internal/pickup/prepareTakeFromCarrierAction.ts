import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPickUp,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { CARRIER_PICKUP_CUTS } from "./CARRIER_PICKUP_CUTS";
import { compilePickUpAction } from "./compilePickUpAction";

/** Prepare the carrier pickup with the cuts that keep its grip from closure. */
export function prepareTakeFromCarrierAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  return compilePickUpAction(context, { interrupts: CARRIER_PICKUP_CUTS });
}
