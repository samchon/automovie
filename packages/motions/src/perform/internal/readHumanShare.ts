import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * The share of a motion an instant names: the share itself, or its event's.
 */
export function prepareReadHumanShare(
  motion: Pick<IAutoMovieMotionHumanPrepared, "events">,
): (instant: number | string) => number {
  return (instant: number | string): number => {
    if (typeof instant === "number") return instant;
    const event: IAutoMovieMotionEvent | undefined = motion.events.find(
      (each: IAutoMovieMotionEvent): boolean => each.name === instant,
    );
    if (event === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "cut",
        axis: "event",
        value: instant,
        feasible: {
          kind: "alternatives",
          values: motion.events.map(
            (each: IAutoMovieMotionEvent): string => each.name,
          ),
        },
        reason: `the action publishes no event named ${instant}`,
        fix: "name one of the action's events, or give the instant as a share from 0 to 1",
      });
    return event.share;
  };
}
