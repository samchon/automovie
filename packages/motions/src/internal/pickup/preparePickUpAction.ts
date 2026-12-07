import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPickUp,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";

import { PICKUP_CUTS } from "./PICKUP_CUTS";

/** Prepare the displayed pickup with its custody and interruption rules. */
export function preparePickUpAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    ...AutoMovieMotionHumanGrip.preparePickUp(context),
    family: "pickUp",
    interrupts: PICKUP_CUTS,
    overlay: true,
  });
}
