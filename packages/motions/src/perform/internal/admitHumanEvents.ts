import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Every event falls within its action, at a share of its duration from 0 to 1:
 * the schedule and the readers take it as a second of the action.
 */
export function admitHumanEvents(
  name: AutoMovieMotionHumanActionKey,
  motion: IAutoMovieMotionHumanPrepared,
): void {
  for (const event of motion.events)
    if (!(event.share >= -1e-9 && event.share <= 1 + 1e-9))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "events",
        value: event.share,
        feasible: { kind: "range", minimum: 0, maximum: 1, unit: "" },
        reason: `the ${name}'s event "${event.name}" falls at ${event.share} of the action, outside its ${motion.duration.toFixed(3)} s`,
        fix: "place every event within its action, at a share from 0 to 1 of its duration",
      });
}
