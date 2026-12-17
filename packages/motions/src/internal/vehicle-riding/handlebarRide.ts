import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import type { AutoMovieMotionHumanVehicleRiding } from "../../templates/carrier/AutoMovieMotionHumanVehicleRiding";
import { admitHumanEntryBase } from "../action-entry/admitHumanEntryBase";
import { admitHumanEntryFreeHand } from "../action-entry/admitHumanEntryFreeHand";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { approachClock } from "./approachClock";
import { gripPair } from "./gripPair";
import { plants } from "./plants";
import { prepareRidingGrips } from "./prepareRidingGrips";
import { prepareSeatedHandlebars } from "./prepareSeatedHandlebars";

/** Compose the vehicle's bank, two footrests and two handgrips. */
export function handlebarRide(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanVehicleRiding.IHandlebarRide>,
  posture: "astride" | "seat",
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { approach, duration, site, feet, grips }: AutoMovieMotionHumanVehicleRiding.IHandlebarRide = context.params;
  const entered: ReturnType<typeof admitHumanEntryBase> = admitHumanEntryBase(
    context,
    ["seated"],
  );
  if (!entered.success) return entered;
  for (const side of ["left", "right"] as const) {
    const free: ReturnType<typeof admitHumanEntryFreeHand> = admitHumanEntryFreeHand(
      context,
      { side, axis: `grips.${side}` },
    );
    if (!free.success) return free;
  }
  const clock: ReturnType<typeof approachClock<"barsHeld">> = approachClock(
    context,
    approach,
    duration,
    "barsHeld",
  );
  if (!clock.success) return clock;
  const prepare: typeof prepareRidingGrips = posture === "seat"
    ? prepareSeatedHandlebars
    : prepareRidingGrips;
  return withContactWarnings(
    prepare(context, {
      clocks: [clock.value],
      operands: [
        {
          type: "ride",
          props: {
            site,
            posture,
            share: 0,
            ...(posture === "astride" ? { feet } : {}),
          },
        },
        ...(posture === "seat" ? plants(feet, "sole") : []),
        ...gripPair(grips, "barsHeld"),
      ],
      decisive: "barsHeld",
    }),
    clock,
  );
}
