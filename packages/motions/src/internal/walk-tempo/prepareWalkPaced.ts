import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import type { WalkStationHorizontalRoot } from "../locomotion/WalkStationHorizontalRoot";
import type { IWalkStationPlan } from "./IWalkStationPlan";
import type { WalkStationHorizontalPoint } from "./WalkStationHorizontalPoint";
import { prepareToFilm } from "./prepare-walk-paced/prepareToFilm";
import { prepareToPlan } from "./prepare-walk-paced/prepareToPlan";
import { prepareWalkClockPosture } from "./prepareWalkClockPosture";

/**
 * A stepping plan played on a tabulated clock.
 *
 * At each film second the body is where the plan has it at the plan second the
 * table gives, so the body can set off late, slow, stand and hurry on its own
 * footprints. The plan's footprints, path and poses are its own; only the film
 * second at which the body passes each of them is the table's. Between two
 * entries the plan second is linear in the film second.
 *
 * @param plan The stepping plan at its own pace.
 * @param step Film seconds between two entries of the clock.
 * @param clock The plan second at each film second `index * step`: 0 first,
 *   the plan's duration last, never falling.
 * @returns The plan on that clock, as long as the table, with its events,
 *   contact windows and decisive instant moved to the first film second that
 *   reaches them.
 */
export function prepareWalkPaced(
  plan: IWalkStationPlan,
  step: number,
  clock: readonly number[],
): IWalkStationPlan {
  const last: number = clock.length - 1;
  const end: number = last * step;
  if (last < 1) return plan;
  const toPlan: (film: number) => number = prepareToPlan(step, clock);
  const toFilm: (planned: number) => number = prepareToFilm(step, clock);
  function moved(ratio: number): number {
    return toFilm(ratio * plan.end) / end;
  }
  const source: WalkStationHorizontalRoot | undefined = plan.horizontalRoot;
  return {
    ...plan,
    end: end,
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
        start: moved(c.start),
        end: moved(c.end),
      }),
    ),
    // The contact is one of the events, moved with them.
    ...(plan.contact === undefined ? {} : { contact: plan.contact }),
    ...(source === undefined
      ? {}
      : {
          horizontalRoot: (film: number): WalkStationHorizontalPoint =>
            source(toPlan(film)),
        }),
    ...prepareWalkClockPosture(plan, toPlan),
  };
}
