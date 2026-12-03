import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Every event falls within its action, in seconds from its start:
 * the schedule and the readers take it as a second of the action.
 */
export function admitHumanEvents(
  name: AutoMovieMotionHumanActionKey,
  motion: IAutoMovieMotionHumanPrepared,
): void {
  for (const event of motion.events)
    if (!(event.time >= -1e-9 && event.time <= motion.end + 1e-9))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "events",
        value: event.time,
        feasible: { kind: "range", minimum: 0, maximum: motion.end, unit: "s" },
        reason: `the ${name}'s event "${event.name}" falls at ${event.time} s, outside its ${motion.end.toFixed(3)} s`,
        fix: "place every event within its action, between zero and its duration in seconds",
      });
}
