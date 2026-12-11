import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanPhases,
} from "../../authoring/index";
import type { AutoMovieMotionHumanVehicleRiding } from "../../carrier/AutoMovieMotionHumanVehicleRiding";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/**
 * Ride a moving elephant astride, with the seat and both thighs carried at
 * the declared site. Enter in the supported pose that will ride the animal.
 */
export function vehicleRidingRideElephant(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanVehicleRiding.ISeatRide>,
): IAutoMovieMotionHumanPrepared {
  const { duration, ...seat }: AutoMovieMotionHumanVehicleRiding.ISeatRide = context.params;
  AutoMovieMotionHumanEntry.base(context, ["seated"]);
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      {
        name: "riding",
        length: HumanMotionBound.above(
          "duration",
          duration,
          0,
          "s",
        ),
        fixed: true,
      },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.ride(context, {
      ...seat,
      phases,
      posture: "astride",
    }),
    parts: [],
    decisive: "riding",
  });
}
