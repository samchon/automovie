import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanVehicleRiding } from "../../templates/carrier/AutoMovieMotionHumanVehicleRiding";
import { admitHumanEntryBase } from "../action-entry/admitHumanEntryBase";
import { admitHumanEntryFreeHand } from "../action-entry/admitHumanEntryFreeHand";
import { prepareHumanSupportedAction } from "../base/prepareHumanSupportedAction";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { approachClock } from "./approachClock";
import { prepareBullGrip } from "./prepareBullGrip";

/**
 * Ride a mechanical bull astride with a single hand on the live handle.
 * The entry pose rides the translated and tilted saddle. The optional
 * attitude share controls how much the rider counter-tilts.
 */
export function vehicleRidingRideMechanicalBull(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanVehicleRiding.IMechanicalBull>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { duration, approach, handle, hand, ...seat }: AutoMovieMotionHumanVehicleRiding.IMechanicalBull = context.params;
  const entered: ReturnType<typeof admitHumanEntryBase> = admitHumanEntryBase(
    context,
    ["seated"],
  );
  if (!entered.success) return entered;
  const free: ReturnType<typeof admitHumanEntryFreeHand> = admitHumanEntryFreeHand(
    context,
    { side: hand, axis: "hand" },
  );
  if (!free.success) return free;
  const clock: ReturnType<typeof approachClock<"handleHeld">> = approachClock(
    context,
    approach,
    duration,
    "handleHeld",
  );
  if (!clock.success) return clock;
  const phases: typeof clock.value = clock.value;
  const support: ReturnType<typeof AutoMovieMotionHumanBase.ride> = AutoMovieMotionHumanBase.ride(
    context,
    {
      ...seat,
      phases,
      posture: "astride",
    },
  );
  return prepareHumanSupportedAction(
    context,
    phases,
    withContactWarnings(support, clock),
    (base: IAutoMovieMotionHumanPreparedPart): ReturnType<typeof prepareBullGrip> => prepareBullGrip(context, phases, base, {
      target: handle,
      side: hand,
      time: "handleHeld",
      take: false,
    }),
  );
}
