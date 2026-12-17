import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanVehicleRiding } from "../../templates/carrier/AutoMovieMotionHumanVehicleRiding";
import { CARRIED_GLIDE } from "./CARRIED_GLIDE";
import { gripPair } from "./gripPair";

/** Stand on a towed deck and take the control that pulls it in both hands. */
export function waterGlide(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanVehicleRiding.IWaterGlide>,
  held: "boomHeld" | "barHeld" | "towHeld",
): ReturnType<typeof CARRIED_GLIDE> {
  const {
    approach,
    duration,
    feet,
    grips,
    pull,
    crouch,
  }: AutoMovieMotionHumanVehicleRiding.IWaterGlide = context.params;
  return CARRIED_GLIDE(context, {
    timing: {
      phases: [
        { name: "approach", length: approach, fixed: true },
        { name: held, length: duration, fixed: true },
      ],
    },
    operands: [
      { type: "glide", props: { on: { type: "deck", feet, pull }, crouch } },
    ],
    groups: [gripPair(grips, held)],
    decisive: held,
  });
}
