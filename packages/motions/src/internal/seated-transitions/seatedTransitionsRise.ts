import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
} from "../../authoring/index";
import type { AutoMovieMotionHumanSeatedTransitions } from "../../everyday/AutoMovieMotionHumanSeatedTransitions";
import { RISE_CUTS } from "./RISE_CUTS";
import type { SeatCue } from "./SeatCue";
import { seatPhases } from "./seatPhases";

/**
 * Rise from a stationary seat onto the grounded feet.
 */
export function seatedTransitionsRise(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanSeatedTransitions.IRise>,
): IAutoMovieMotionHumanPrepared {
  const { seatOff, standing, seconds, push }: AutoMovieMotionHumanSeatedTransitions.IRise = context.params;
  const phases: IAutoMovieMotionHumanPhases<SeatCue<"standing">> =
    seatPhases(context, seatOff, "standing", standing, seconds);
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.standUp(context, {
      phases,
      times: { seatOff: "seatOff", standing: "standing" },
      ...(push === undefined ? {} : { push }),
    }),
    parts: [],
    family: "rise",
    decisive: "standing",
    interrupts: RISE_CUTS,
  });
}
