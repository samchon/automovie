import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

/**
 * The segment of a curve that holds a second, the later one at a shared key: a
 * binary search over the key times that keeps no cursor between reads, as ozz
 * samples a key by its times (ozz-animation `744eb9d`,
 * `src/animation/runtime/sampling_job.cc`, whose cached cursor is left out).
 */
export function prepareFindPreparedSegment({
  times,
}: Pick<IAutoMovieMotionHumanPreparedCurve, "times">): (t: number) => number {
  const count: number = times.length;
  if (count <= 2) return (): number => 0;
  const lastSegment: number = count - 2;
  const firstTime: number = times[0]!;
  const lastKeyTime: number = times[lastSegment]!;
  return (t: number): number => {
    if (t < firstTime) return 0;
    if (t >= lastKeyTime) return lastSegment;
    let low: number = 0;
    let high: number = lastSegment;
    while (low < high) {
      const mid: number = (low + high + 1) >>> 1;
      if (times[mid]! <= t) low = mid;
      else high = mid - 1;
    }
    return low;
  };
}
