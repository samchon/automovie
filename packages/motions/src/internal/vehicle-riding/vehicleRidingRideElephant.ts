import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/index";
import type { AutoMovieMotionHumanVehicleRiding } from "../../templates/carrier/AutoMovieMotionHumanVehicleRiding";
import { admitHumanEntryBase } from "../action-entry/admitHumanEntryBase";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { compileVehicleRideElephant } from "./compileVehicleRideElephant";

/**
 * Ride a moving elephant astride, with the seat and both thighs carried at
 * the declared site. Enter in the supported pose that will ride the animal.
 */
export function vehicleRidingRideElephant(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanVehicleRiding.ISeatRide>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { duration, ...seat }: AutoMovieMotionHumanVehicleRiding.ISeatRide = context.params;
  const seated: ReturnType<typeof admitHumanEntryBase> = admitHumanEntryBase(
    context,
    ["seated"],
  );
  if (!seated.success) return seated;
  const timed: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "duration",
    duration,
    {
      kind: "range",
      minimum: 0,
      maximum: null,
      unit: "s",
      open: "minimum",
    },
  );
  if (!timed.success) return timed;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"riding">> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        {
          name: "riding",
          length: timed.value,
          fixed: true,
        },
      ],
    },
  );
  if (!clock.success) return clock;
  return compileVehicleRideElephant(context, {
    clocks: [clock.value],
    operands: [{ type: "ride", props: { ...seat, posture: "astride" } }],
  });
}
