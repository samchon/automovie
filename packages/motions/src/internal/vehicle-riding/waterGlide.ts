import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
} from "../../primitives/human/authoring/index";
import type { AutoMovieMotionHumanVehicleRiding } from "../../templates/carrier/AutoMovieMotionHumanVehicleRiding";
import { admitHumanEntryFreeHand } from "../action-entry/admitHumanEntryFreeHand";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { approachClock } from "./approachClock";
import { gripPair } from "./gripPair";
import { prepareRidingGrips } from "./prepareRidingGrips";
import { prepareHumanBaseSummary } from "../part-composition/prepareHumanBaseSummary";

/** Use the same deck law for the three supplied sources of pull. */
export function waterGlide(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanVehicleRiding.IWaterGlide>,
  cue: "boomHeld" | "barHeld" | "towHeld",
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const { approach, duration, feet, grips, pull, crouch }: AutoMovieMotionHumanVehicleRiding.IWaterGlide = context.params;
  for (const side of ["left", "right"] as const) {
    const free: ReturnType<typeof admitHumanEntryFreeHand> = admitHumanEntryFreeHand(
      context,
      { side, axis: `grips.${side}` },
    );
    if (!free.success) return free;
  }
  const clock: ReturnType<typeof approachClock<typeof cue>> = approachClock(
    context,
    approach,
    duration,
    cue,
  );
  if (!clock.success) return clock;
  const phases: typeof clock.value = clock.value;
  const prepared: ReturnType<typeof AutoMovieMotionHumanBase.glide> = AutoMovieMotionHumanBase.glide(
    context,
    {
      phases,
      on: { type: "deck", feet, pull },
      ...(crouch === undefined ? {} : { crouch }),
    },
  );
  // The refused glide's own span has no clock form; keep its event-free prefix.
  if (!prepared.success) return withContactWarnings(prepared.value === null
    ? { ...prepared, value: null }
    : prepareHumanBaseSummary(context, {
        summaries: [{ end: prepared.value.end, events: () => [] }],
        parts: [prepared],
      }), clock);
  const base: typeof prepared.value = prepared.value;
  return withContactWarnings(
    prepareRidingGrips(context, {
      clocks: [phases],
      parts: [prepared],
      contexts: [AutoMovieMotionHumanAuthoring.over(context, [base])],
      operands: gripPair(grips, cue, base),
      decisive: cue,
    }),
    clock,
  );
}
