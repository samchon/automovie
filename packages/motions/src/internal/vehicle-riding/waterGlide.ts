import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionError,
  IAutoMovieResult,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
} from "../../authoring/index";
import type { AutoMovieMotionHumanVehicleRiding } from "../../carrier/AutoMovieMotionHumanVehicleRiding";
import { admitHumanEntryFreeHand } from "../action-entry/requireHumanEntryFreeHand";
import { approachClock } from "./approachClock";
import { gripPair } from "./gripPair";

/** Use the same deck law for the three supplied sources of pull. */
export function waterGlide(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanVehicleRiding.IWaterGlide>,
  cue: "boomHeld" | "barHeld" | "towHeld",
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const { approach, duration, feet, grips, pull, crouch }: AutoMovieMotionHumanVehicleRiding.IWaterGlide = context.params;
  for (const side of ["left", "right"] as const) {
    const free = admitHumanEntryFreeHand(context, { side, axis: `grips.${side}` });
    if (!free.success) return free;
  }
  const clock = approachClock(context, approach, duration, cue);
  if (!clock.success) return clock;
  const phases = clock.value;
  const prepared = AutoMovieMotionHumanBase.glide(context, {
    phases,
    on: { type: "deck", feet, pull },
    ...(crouch === undefined ? {} : { crouch }),
  });
  if (!prepared.success) return prepared.value === null
    ? { ...prepared, value: null }
    : AutoMovieMotionHumanAuthoring.prepareResult(context, {
        phases: { end: prepared.value.end, events: () => [] }, base: prepared, parts: [],
      });
  const base = prepared.value;
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base: prepared,
    parts: gripPair(
      AutoMovieMotionHumanAuthoring.over(context, [base]),
      phases,
      grips,
      cue,
      base,
    ),
    decisive: cue,
  });
}
