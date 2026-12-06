import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** The requested seconds belong to one cell on the film clock. */
export function coversCell(
  times: readonly number[],
  { start, end }: IAutoMovieMotionInterval,
): boolean {
  return times.length === 2 && times[0]! <= start && end <= times[1]!;
}
