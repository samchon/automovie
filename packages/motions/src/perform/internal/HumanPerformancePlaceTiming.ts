import type {
  IAutoMovieIntentTiming,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
} from "@automovie/interface";

import { motionHumanContact } from "../../compose/internal/motionHumanContact";

/*
 * The timing the schedule reads of a placed or trial action
 * (`HumanPerformancePlace.place`): the part of the plan left after the share it
 * enters at, its contact and events on that part. The contact is the plan's
 * contact event, named only when that event lies on the part, so the schedule
 * places it as it places the event.
 * Parameter plan: The action's plan.
 * Parameter share: The share of the plan the action enters at.
 * Returns: The timing.
 */
export function HumanPerformancePlaceTiming(
  plan: Pick<
    IAutoMovieMotionHumanActionPlan,
    "duration" | "contact" | "events"
  >,
  share: number,
): IAutoMovieIntentTiming {
  const active: number = (1 - share) * plan.duration;
  const contact: number | undefined = motionHumanContact.share(plan);
  return {
    duration: active,
    ...(contact === undefined || contact < share
      ? {}
      : { contact: plan.contact }),
    events: plan.events
      .filter((e: IAutoMovieMotionEvent): boolean => e.share >= share)
      .map(
        (e: IAutoMovieMotionEvent): IAutoMovieMotionEvent => ({
          name: e.name,
          share: active === 0 ? 0 : (e.share - share) / (1 - share),
        }),
      ),
  };
}
