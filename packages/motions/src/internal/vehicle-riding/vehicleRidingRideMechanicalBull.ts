import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanGrip,
} from "../../authoring/index";
import type { AutoMovieMotionHumanVehicleRiding } from "../../carrier/AutoMovieMotionHumanVehicleRiding";
import { approachClock } from "./approachClock";
import { admitHumanEntryBase } from "../action-entry/requireHumanEntryBase";
import { admitHumanEntryFreeHand } from "../action-entry/requireHumanEntryFreeHand";

/**
 * Ride a mechanical bull astride with a single hand on the live handle.
 * The entry pose rides the translated and tilted saddle. The optional
 * attitude share controls how much the rider counter-tilts.
 */
export function vehicleRidingRideMechanicalBull(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanVehicleRiding.IMechanicalBull>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { duration, approach, handle, hand, ...seat }: AutoMovieMotionHumanVehicleRiding.IMechanicalBull = context.params;
  const entered = admitHumanEntryBase(context, ["seated"]);
  if (!entered.success) return entered;
  const free = admitHumanEntryFreeHand(context, { side: hand, axis: "hand" });
  if (!free.success) return free;
  const clock = approachClock(context, approach, duration, "handleHeld");
  if (!clock.success) return clock;
  const phases = clock.value;
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.ride(context, {
      ...seat,
      phases,
      posture: "astride",
    });
  const riding: IAutoMovieMotionHumanActionContext =
    AutoMovieMotionHumanAuthoring.over(context, [base]);
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base,
    parts: [
      AutoMovieMotionHumanGrip.on(riding, {
        phases,
        target: handle,
        side: hand,
        time: "handleHeld",
        take: false,
        beneath: base,
      }),
    ],
    decisive: "handleHeld",
  });
}
