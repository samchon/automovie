import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

/**
 * Prepare the phase between adjacent touchdowns, at rest outside the track.
 * Parameter touchdowns: The touchdowns, ride seconds, increasing.
 * Returns: The reader of 0 to 1, from ride seconds.
 */
export function prepareHumanEquestrianRhythmPhase(
  touchdowns: readonly number[],
): (t: number) => number {
  const last: number = touchdowns.length - 1;
  if (last < 1) return (): number => 0;
  const segment: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      touchdowns.length,
      (index: number): number => touchdowns[index]!,
      "next",
    );
  const intervals: readonly ((t: number) => number)[] = touchdowns.slice(1).map(
    (end: number, index: number): ((t: number) => number) => {
      const start: number = touchdowns[index]!;
      const length: number = end - start;
      return (t: number): number => (t - start) / length;
    },
  );
  return (t: number): number => {
    if (t <= touchdowns[0]! || t >= touchdowns[last]!) return 0;
    return intervals[segment(t)]!(t);
  };
}
