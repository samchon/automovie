import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/index";
import type { AutoMovieMotionHumanSeatedTransitions } from "../../templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions";
import { UPPER_BODY_YIELDS } from "../entry-support/UPPER_BODY_YIELDS";
import { prepareHumanBaseOnly } from "../part-composition/prepareHumanBaseOnly";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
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
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const { side, by }: AutoMovieMotionHumanSeatedTransitions.IShift = context.params;
  const measured: ReturnType<typeof AutoMovieMotionHumanBase.measureScoot> | undefined =
    context.params.seatOff === undefined ||
    context.params.seatContact === undefined ||
    context.params.seconds === undefined
      ? AutoMovieMotionHumanBase.measureScoot(context, { by })
      : undefined;
  if (measured !== undefined && !measured.success) return measured;
  const measure: IAutoMovieMotionHumanBase.IScootMeasure | undefined = measured?.value;
  const seatOff: number =
    context.params.seatOff ?? measure!.slide * measure!.seatOff;
  const seatContact: number =
    context.params.seatContact ??
    seatOff + measure!.slide * (measure!.seatContact - measure!.seatOff);
  const seconds: number =
    context.params.seconds ??
    seatContact + measure!.slide * (1 - measure!.seatContact);
  const clock: ReturnType<typeof seatPhases<"seatContact">> =
    seatPhases(context, seatOff, "seatContact", seatContact, seconds);
  if (!clock.success) return withContactWarnings(clock, measured);
  const phases: IAutoMovieMotionHumanPhases<SeatCue<"seatContact">> = clock.value;
  const shifted: ReturnType<typeof AutoMovieMotionHumanBase.scoot> = AutoMovieMotionHumanBase.scoot(
    context,
    {
      phases,
      times: { seatOff: "seatOff", seatContact: "seatContact" },
      by,
      ...(side === undefined ? {} : { side }),
    },
  );
  if (!shifted.success) return withContactWarnings(shifted, measured, clock);
  return withContactWarnings(
    prepareHumanBaseOnly(context, {
      clocks: [phases],
      parts: [shifted.value],
      family: "shift",
      decisive: "seatContact",
      interrupts: SHIFT_CUTS,
      yields: UPPER_BODY_YIELDS,
    }),
    measured,
    clock,
    shifted,
  );
}
