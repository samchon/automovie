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
    if (!(event.ratio >= -1e-9 && event.ratio <= 1 + 1e-9))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "events",
        value: event.ratio,
        feasible: { kind: "range", minimum: 0, maximum: 1, unit: "" },
        reason: `the ${name}'s event "${event.name}" falls at ${event.ratio} of the action, outside its ${motion.end.toFixed(3)} s`,
        fix: "place every event within its action, at a share from 0 to 1 of its duration",
      });
}
