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
import { plants } from "./plants";

/** Compose the vehicle's bank, two footrests and two handgrips. */
export function handlebarRide(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanVehicleRiding.IHandlebarRide>,
  posture: "astride" | "seat",
): IAutoMovieMotionHumanPrepared {
  const { approach, duration, site, feet, grips }: AutoMovieMotionHumanVehicleRiding.IHandlebarRide = context.params;
  AutoMovieMotionHumanEntry.base(context, ["seated"]);
  AutoMovieMotionHumanEntry.free(context, {
    side: "left",
    axis: "grips.left",
  });
  AutoMovieMotionHumanEntry.free(context, {
    side: "right",
    axis: "grips.right",
  });
  const phases = approachClock(context, approach, duration, "barsHeld");
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.ride(context, {
      phases,
      site,
      posture,
      share: 0,
      ...(posture === "astride" ? { feet } : {}),
    });
  const riding: IAutoMovieMotionHumanActionContext =
    AutoMovieMotionHumanAuthoring.over(context, [base]);
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [
      ...(posture === "seat" ? plants(riding, phases, feet, "sole") : []),
      ...gripPair(riding, phases, grips, "barsHeld", base),
    ],
    decisive: "barsHeld",
  });
}
