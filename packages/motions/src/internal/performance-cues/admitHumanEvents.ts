import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Admit events in the action's own seconds with a one-nanosecond edge tolerance. */
export function admitHumanEvents(
  name: AutoMovieMotionHumanActionKey,
  motion: IAutoMovieMotionHumanPrepared,
): void {
  if (!Number.isFinite(motion.end))
    throw new AutoMovieMotionHumanRefusal({
      structural: true,
      kind: "parameter",
      axis: "duration",
      value: motion.end,
      reason: `the ${name}'s duration is not finite`,
      fix: "give the action a finite duration in seconds",
    });
  AutoMovieMotionHumanRefusal.Bound.least("duration", motion.end, 0, "s");
  for (const event of motion.events)
    if (!(event.time >= -1e-9 && event.time <= motion.end + 1e-9))
      throw new AutoMovieMotionHumanRefusal({
        structural: !Number.isFinite(event.time),
        kind: "parameter",
        axis: "events",
        value: event.time,
        feasible: { kind: "range", minimum: 0, maximum: motion.end, unit: "s" },
        reason: `the ${name}'s event "${event.name}" falls at ${event.time} s, outside its ${motion.end.toFixed(3)} s`,
        fix: "place every event within its action, between zero and its duration in seconds",
      });
}
