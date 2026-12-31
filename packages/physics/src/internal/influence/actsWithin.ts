import type { IAutoMovieMotionInterval } from "@automovie/interface";

/**
 * Whether something with a duration acts at some second of an interval.
 *
 * An interval without a length is one second, so what begins there acts.
 */
export function actsWithin(
  { start, end }: IAutoMovieMotionInterval,
  interval: IAutoMovieMotionInterval,
): boolean {
  return (
    start < end &&
    end > interval.start &&
    (start < interval.end || start <= interval.start)
  );
}
