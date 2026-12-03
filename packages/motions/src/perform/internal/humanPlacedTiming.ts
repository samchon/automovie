import type {
  IAutoMovieIntentTiming,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

/*
 * The timing the schedule reads: the part of a motion left after the second it
 * is entered at, with the decisive instant and the events on that part.
 */
export function prepareHumanPlacedTiming(
  motion: Pick<
    IAutoMovieMotionHumanPrepared,
    "end" | "decisive" | "events"
  >,
): (entry: number) => IAutoMovieIntentTiming {
  const { end, decisive } = motion;

  // The decisive event's last second; none where the motion has no such event.
  const last: number = motion.events.reduce(
    (latest: number, event: IAutoMovieMotionEvent): number =>
      event.name === decisive ? Math.max(latest, event.time) : latest,
    -Infinity,
  );
  return (entry: number): IAutoMovieIntentTiming => {
    const active: number = end - entry;
    return {
      duration: active,
      ...(last >= entry ? { contact: decisive } : {}),
      events: motion.events
        .filter((event: IAutoMovieMotionEvent): boolean => event.time >= entry)
        .map(
          (event: IAutoMovieMotionEvent): IAutoMovieMotionEvent => ({
            name: event.name,
            time: event.time - entry,
          }),
        ),
    };
  };
}
