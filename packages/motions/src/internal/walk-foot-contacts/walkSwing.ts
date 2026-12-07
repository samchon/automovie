import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWalkGait,
} from "@automovie/interface";

import type { IWalkLocomoteSwingPlaces } from "../locomotion/IWalkLocomoteSwingPlaces";
import type { IWalkLocomoteSwingsSwing } from "../walking-terrain/IWalkLocomoteSwingsSwing";
import { type IWalkFootEnd } from "./IWalkFootEnd";
import type { IScheduled } from "./walk-swing/IScheduled";
import type { ReadSwing } from "./walk-swing/ReadSwing";
import type { Swing } from "./walk-swing/Swing";
import { prepareSide } from "./walk-swing/prepareSide";

/**
 * Prepare every swing of a plan from the stance reader that owns its endpoints:
 * for each swing the departure, its two predecessors a `WALK_TICK` apart, the
 * arrival and the other foot's stance at mid-swing are read once as the plan is
 * made, and the returned lookup hands back the swing's prepared reader, which
 * evaluates it at any ratio.
 * @param body The plan's fixed body.
 * @param gait The gait's lift, straight leg and landing rule.
 * @param at The stance endpoint reader, in action seconds.
 * @param swings Every swing of the plan, from its step schedule.
 * @param closing Whether a foot's swing landing at a second lands in its
 * closing stance, which it sets down into at rest whatever the gait; none
 * when absent.
 * @param stepped Whether a foot's swing landing at a second is a flight
 * gait's step in place (`walkStepsFootprints`' `walked`), which lifts the
 * foot as a walk does (`walk.LIFT`) and sets it down at rest; none when
 * absent.
 * @returns The lookup of a scheduled swing's prepared ratio reader.
 */
export function walkSwing(
  body: IAutoMovieMotionHumanBody,
  gait: Pick<
    IAutoMovieMotionHumanWalkGait,
    "lift" | "stiff" | "swing" | "toeClearance" | "width"
  >,
  at: (side: AutoMovieHumanSide, t: number) => IWalkFootEnd,
  swings: readonly IWalkLocomoteSwingsSwing[],
  places: IWalkLocomoteSwingPlaces,
  closing: (side: AutoMovieHumanSide, on: number) => boolean = (): boolean =>
    false,
  stepped: (side: AutoMovieHumanSide, on: number) => boolean = (): boolean =>
    false,
): (side: AutoMovieHumanSide, swing: Swing) => ReadSwing {
  const left: (swing: Swing) => ReadSwing = prepareSide(
    body,
    gait,
    at,
    closing,
    stepped,
    "left",
  );
  const right: (swing: Swing) => ReadSwing = prepareSide(
    body,
    gait,
    at,
    closing,
    stepped,
    "right",
  );
  const scheduled: readonly IScheduled[] = swings.map(
    (swing: IWalkLocomoteSwingsSwing): IScheduled => ({
      on: swing.on,
      read: (swing.side === "left" ? left : right)(swing),
    }),
  );
  return (side: AutoMovieHumanSide, swing: Swing): ReadSwing => {
    const place: number | undefined = places[side][swing.place];
    const found: IScheduled | undefined =
      place === undefined ? undefined : scheduled[place];
    if (found === undefined || found.on !== swing.on)
      throw new Error(
        `walkSwing: the ${side} swing from ${swing.off} s to ${swing.on} s is not one of the plan's scheduled swings.`,
      );
    return found.read;
  };
}
