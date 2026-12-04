import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import type { IWalkStationPlan } from "../../compose/locomotion/IWalkStationPlan";
import type { IWalkTempoClock } from "./IWalkTempoClock";
import type { IWalkTempoPlan } from "./IWalkTempoPlan";
import type { WalkStationHorizontalPoint } from "../../compose/locomotion/WalkStationHorizontalPoint";
import { prepareWalkClockPosture } from "./prepareWalkClockPosture";

/*
 * Prepare the pose, events and contacts sent through the same clock.
 */
export function retimeWalk(
  plan: IWalkTempoPlan,
  clock: IWalkTempoClock,
): IWalkStationPlan {
  const { toPlan, toFilm }: IWalkTempoClock = clock;
  const duration: number = toFilm(plan.end);
  const planned: number = plan.end;
  function retimed(ratio: number): number {
    return toFilm(ratio * planned) / duration;
  }
  const source: IWalkTempoPlan["horizontalRoot"] = plan.horizontalRoot;
  function filmTime(t: number): number {
    return Math.min(duration, Math.max(0, t));
  }
  return {
    ...plan,
    end: duration,
    events: plan.events.map(
      (e: IAutoMovieMotionEvent): IAutoMovieMotionEvent => ({
        ...e,
        time: toFilm(e.time),
      }),
    ),
    contacts: plan.contacts.map(
      (
        c: IAutoMovieMotionHumanContactWindow,
      ): IAutoMovieMotionHumanContactWindow => ({
        ...c,
        start: retimed(c.start),
        end: retimed(c.end),
      }),
    ),
    // The contact is one of the events, moved with them.
    ...(plan.contact === undefined ? {} : { contact: plan.contact }),
    ...(source === undefined
      ? {}
      : {
          horizontalRoot: (t: number): WalkStationHorizontalPoint => {
            const film: number = filmTime(t);
            return source(toPlan(film), film);
          },
        }),
    ...prepareWalkClockPosture(plan, toPlan, filmTime),
  };
}
