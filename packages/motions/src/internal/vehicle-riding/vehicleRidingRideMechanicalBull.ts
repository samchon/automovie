import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanGrip,
} from "../../authoring/index";
import type { AutoMovieMotionHumanVehicleRiding } from "../../carrier/AutoMovieMotionHumanVehicleRiding";
import { approachClock } from "./approachClock";

/**
 * Ride a mechanical bull astride with a single hand on the live handle.
 * The entry pose rides the translated and tilted saddle. The optional
 * attitude share controls how much the rider counter-tilts.
 */
export function vehicleRidingRideMechanicalBull(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanVehicleRiding.IMechanicalBull>,
): IAutoMovieMotionHumanPrepared {
  const { duration, approach, handle, hand, ...seat }: AutoMovieMotionHumanVehicleRiding.IMechanicalBull = context.params;
  AutoMovieMotionHumanEntry.base(context, ["seated"]);
  AutoMovieMotionHumanEntry.free(context, { side: hand, axis: "hand" });
  const phases = approachClock(context, approach, duration, "handleHeld");
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.ride(context, {
      ...seat,
      phases,
      posture: "astride",
    });
  const riding: IAutoMovieMotionHumanActionContext =
    AutoMovieMotionHumanAuthoring.over(context, [base]);
  return AutoMovieMotionHumanAuthoring.prepare(context, {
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
