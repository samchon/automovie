import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * The share of a motion an instant names: the share itself, or its event's.
 */
export function readHumanShare(
  at: number | string,
  motion: Pick<IAutoMovieMotionHumanPrepared, "events">,
): number {
  if (typeof at === "number") return at;
  const event: IAutoMovieMotionEvent | undefined = motion.events.find(
    (each: IAutoMovieMotionEvent): boolean => each.name === at,
  );
  if (event === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "cut",
      axis: "event",
      value: at,
      feasible: {
        kind: "alternatives",
        values: motion.events.map(
          (each: IAutoMovieMotionEvent): string => each.name,
        ),
      },
      reason: `the action publishes no event named ${at}`,
      fix: "name one of the action's events, or give the instant as a share from 0 to 1",
    });
  return event.share;
}
