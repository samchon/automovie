import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPrepared, IAutoMovieMotionHumanPhases } from "@automovie/interface";
import { AutoMovieMotionHumanAuthoring, AutoMovieMotionHumanBase } from "../../authoring/index";

import type { AutoMovieMotionHumanSeatedTransitions } from "../../everyday/AutoMovieMotionHumanSeatedTransitions";
import type { SeatCue } from "./SeatCue";
import { seatPhases } from "./seatPhases";
import { SHIFT_CUTS } from "./SHIFT_CUTS";

/**
 * Shift one place along the current stationary seat.
 */
export function seatedTransitionsShift(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanSeatedTransitions.IShift>,
): IAutoMovieMotionHumanPrepared {
  const { seatOff, seatContact, seconds, side, by }: AutoMovieMotionHumanSeatedTransitions.IShift = context.params;
  const phases: IAutoMovieMotionHumanPhases<SeatCue<"seatContact">> =
    seatPhases(context, seatOff, "seatContact", seatContact, seconds);
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.scoot(context, {
      phases,
      times: { seatOff: "seatOff", seatContact: "seatContact" },
      by,
      ...(side === undefined ? {} : { side }),
    }),
    parts: [],
    family: "shift",
    decisive: "seatContact",
    interrupts: SHIFT_CUTS,
  });
}
