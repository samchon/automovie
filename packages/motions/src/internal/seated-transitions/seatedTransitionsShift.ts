import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
} from "../../authoring/index";
import type { AutoMovieMotionHumanSeatedTransitions } from "../../everyday/AutoMovieMotionHumanSeatedTransitions";
import { UPPER_BODY_YIELDS } from "../entry-support/UPPER_BODY_YIELDS";
import { SHIFT_CUTS } from "./SHIFT_CUTS";
import type { SeatCue } from "./SeatCue";
import { seatPhases } from "./seatPhases";

/**
 * Shift one place along the current stationary seat, each seat time the
 * author leaves out read from the body's measured slide
 * (`AutoMovieMotionHumanBase.measureScoot`): the seat bones unweight over
 * the slide's opening share, the slide runs to their full bearing, and the
 * act ends as the slide does.
 */
export function seatedTransitionsShift(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanSeatedTransitions.IShift>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, null> {
  const { side, by }: AutoMovieMotionHumanSeatedTransitions.IShift = context.params;
  const measured =
    context.params.seatOff === undefined ||
    context.params.seatContact === undefined ||
    context.params.seconds === undefined
      ? AutoMovieMotionHumanBase.measureScoot(context, { by })
      : undefined;
  if (measured !== undefined && !measured.success) return measured;
  const measure = measured?.value;
  const seatOff: number =
    context.params.seatOff ?? measure!.slide * measure!.seatOff;
  const seatContact: number =
    context.params.seatContact ??
    seatOff + measure!.slide * (measure!.seatContact - measure!.seatOff);
  const seconds: number =
    context.params.seconds ??
    seatContact + measure!.slide * (1 - measure!.seatContact);
  const phases: IAutoMovieMotionHumanPhases<SeatCue<"seatContact">> =
    seatPhases(context, seatOff, "seatContact", seatContact, seconds);
  const shifted = AutoMovieMotionHumanBase.scoot(context, {
      phases,
      times: { seatOff: "seatOff", seatContact: "seatContact" },
      by,
      ...(side === undefined ? {} : { side }),
  });
  if (!shifted.success) return shifted;
  const value = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: shifted.value,
    yields: UPPER_BODY_YIELDS,
    parts: [],
    family: "shift",
    decisive: "seatContact",
    interrupts: SHIFT_CUTS,
  });
  return { ...shifted, value };
}
