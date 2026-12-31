import type { IAutoMovieMotionInterval } from "@automovie/interface";

/**
 * Whether something acts at a second. What ends there has ceased, unless the whole request ends too.
 *
 * @param until End of the time that is asked.
 */
export function actsAt(
  { start, end }: IAutoMovieMotionInterval,
  second: number,
  until: number,
): boolean {
  return (
    second >= start && (second < end || (second === end && end >= until))
  );
}
