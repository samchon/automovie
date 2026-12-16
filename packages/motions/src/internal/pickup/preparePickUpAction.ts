import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPickUp,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { PICKUP_CUTS } from "./PICKUP_CUTS";
import { compilePickUpAction } from "./compilePickUpAction";

/** Prepare the displayed pickup with its custody and interruption rules. */
export function preparePickUpAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const pickup: ReturnType<typeof AutoMovieMotionHumanGrip.preparePickUp> = AutoMovieMotionHumanGrip.preparePickUp(
    context,
  );
  if (!pickup.success) return pickup;
  const prepared: ReturnType<typeof compilePickUpAction> = compilePickUpAction(context, {
    summaries: [pickup.value.phases],
    parts: [pickup.value.base],
    tails: [pickup.value.parts],
    decisive: pickup.value.decisive,
    interrupts: PICKUP_CUTS,
  });
  return pickup.warnings === undefined
    ? prepared
    : {
        ...prepared,
        warnings: [...pickup.warnings, ...(prepared.warnings ?? [])],
      };
}
