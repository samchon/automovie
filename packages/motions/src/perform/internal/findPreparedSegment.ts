import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

/*
 * The segment of a curve that holds a second, the later one at a shared key: a
 * binary search over the key times that keeps no cursor between reads, as ozz
 * samples a key by its times (ozz-animation `744eb9d`,
 * `src/animation/runtime/sampling_job.cc`, whose cached cursor is left out).
 */
export function prepareFindPreparedSegment({
  times,
}: IAutoMovieMotionHumanPreparedCurve): (t: number) => number {
  const count: number = times.length;
  const timeAt = (index: number): number => times[index]!;
  return (t: number): number =>
    AutoMovieEngineKeyframeSearch.segment(count, timeAt, t, "next");
}
