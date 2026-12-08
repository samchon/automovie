import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEntry,
} from "../../authoring/index";
import type { AutoMovieMotionHumanVehicleRiding } from "../../carrier/AutoMovieMotionHumanVehicleRiding";
import { approachClock } from "./approachClock";
import { gripPair } from "./gripPair";

/** Use the same deck law for the three supplied sources of pull. */
export function waterGlide(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanVehicleRiding.IWaterGlide>,
  cue: "boomHeld" | "barHeld" | "towHeld",
): IAutoMovieMotionHumanPrepared {
  const { approach, duration, feet, grips, pull, crouch }: AutoMovieMotionHumanVehicleRiding.IWaterGlide = context.params;
  AutoMovieMotionHumanEntry.free(context, {
    side: "left",
    axis: "grips.left",
  });
  AutoMovieMotionHumanEntry.free(context, {
    side: "right",
    axis: "grips.right",
  });
  const phases = approachClock(context, approach, duration, cue);
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.glide(context, {
      phases,
      on: { type: "deck", feet, pull },
      ...(crouch === undefined ? {} : { crouch }),
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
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
