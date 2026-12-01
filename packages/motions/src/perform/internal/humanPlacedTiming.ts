import type {
  IAutoMovieIntentTiming,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

/*
 * The timing the schedule reads: the part of a motion left after the share it
 * is entered at, with the decisive instant and the events on that part.
 */
export function humanPlacedTiming(
  motion: Pick<
    IAutoMovieMotionHumanPrepared,
    "duration" | "decisive" | "events"
  >,
  share: number,
): IAutoMovieIntentTiming {
  const active: number = (1 - share) * motion.duration;
  const events: readonly IAutoMovieMotionEvent[] = motion.events.filter(
    (event: IAutoMovieMotionEvent): boolean => event.share >= share,
  );
  return {
    duration: active,
    ...(events.some(
      (event: IAutoMovieMotionEvent): boolean =>
        event.name === motion.decisive,
    )
      ? { contact: motion.decisive }
      : {}),
    events: events.map(
      (event: IAutoMovieMotionEvent): IAutoMovieMotionEvent => ({
        name: event.name,
        share: active === 0 ? 0 : (event.share - share) / (1 - share),
      }),
    ),
  };
}
