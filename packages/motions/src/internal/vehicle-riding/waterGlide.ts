import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieMotionHumanVehicleRiding } from "../../templates/carrier/AutoMovieMotionHumanVehicleRiding";
import { admitHumanEntryFreeHand } from "../action-entry/admitHumanEntryFreeHand";
import { approachClock } from "./approachClock";
import { prepareWaterGlide } from "./prepareWaterGlide";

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
  // Each grip judges its reach on the glide beneath it.
  return prepareWaterGlide(context, {
    clocks: [clock.value],
    operands: [
      {
        type: "glide",
        timing: clock,
        props: {
          on: { type: "deck", feet, pull },
          ...(crouch === undefined ? {} : { crouch }),
        },
      },
      {
        type: "gripOn",
        beneath: true,
        props: { target: grips.left, side: "left", time: cue, take: false },
      },
      {
        type: "gripOn",
        beneath: true,
        props: { target: grips.right, side: "right", time: cue, take: false },
      },
    ],
    decisive: cue,
  });
}
