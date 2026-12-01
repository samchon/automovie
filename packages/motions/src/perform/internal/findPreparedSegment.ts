import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

/*
 * The segment of a curve that holds a second, the later one at a shared key: a
 * binary search over the key times that keeps no cursor between reads, as ozz
 * samples a key by its times (ozz-animation `744eb9d`,
 * `src/animation/runtime/sampling_job.cc`, whose cached cursor is left out). It
 * searches the array in place, so a sample hands no reader to a search.
 */
export function findPreparedSegment(
  curve: IAutoMovieMotionHumanPreparedCurve,
  seconds: number,
): number {
  let low: number = 0;
  let high: number = curve.times.length - 1;
  while (high - low > 1) {
    const middle: number = (low + high) >> 1;
    if (curve.times[middle]! <= seconds) low = middle;
    else high = middle;
  }
  return low;
}
