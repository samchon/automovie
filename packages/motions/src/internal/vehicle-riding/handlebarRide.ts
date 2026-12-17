import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanVehicleRiding } from "../../templates/carrier/AutoMovieMotionHumanVehicleRiding";
import { CARRIED_RIDE } from "./CARRIED_RIDE";
import { gripPair } from "./gripPair";

/** Ride rigidly with the feet on their rests and take both bar grips. */
export function handlebarRide(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanVehicleRiding.IHandlebarRide>,
  posture: "astride" | "seat",
): ReturnType<typeof CARRIED_RIDE> {
  const {
    approach,
    duration,
    site,
    feet,
    grips,
  }: AutoMovieMotionHumanVehicleRiding.IHandlebarRide = context.params;
  return CARRIED_RIDE(context, {
    timing: {
      phases: [
        { name: "approach", length: approach, fixed: true },
        { name: "barsHeld", length: duration, fixed: true },
      ],
    },
    operands: [{ type: "ride", props: { site, posture, share: 0, feet } }],
    groups: [gripPair(grips, "barsHeld")],
    decisive: "barsHeld",
  });
}
