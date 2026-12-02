import type {
  IAutoMovieIntentTiming,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

/*
 * The timing the schedule reads: the part of a motion left after the share it
 * is entered at, with the decisive instant and the events on that part.
 */
export function prepareHumanPlacedTiming(
  motion: Pick<
    IAutoMovieMotionHumanPrepared,
    "end" | "decisive" | "events"
  >,
): (ratio: number) => IAutoMovieIntentTiming {
  const { end: duration, decisive } = motion;

  // The decisive event's last share; none where the motion has no such event.
  const last: number = motion.events.reduce(
    (latest: number, event: IAutoMovieMotionEvent): number =>
      event.name === decisive ? Math.max(latest, event.ratio) : latest,
    -Infinity,
  );
  return (ratio: number): IAutoMovieIntentTiming => {
    const active: number = (1 - ratio) * duration;
    return {
      duration: active,
      ...(last >= ratio ? { contact: decisive } : {}),
      events: motion.events
        .filter((event: IAutoMovieMotionEvent): boolean => event.ratio >= ratio)
        .map(
          (event: IAutoMovieMotionEvent): IAutoMovieMotionEvent => ({
            name: event.name,
            ratio: active === 0 ? 0 : (event.ratio - ratio) / (1 - ratio),
          }),
        ),
    };
  };
}
