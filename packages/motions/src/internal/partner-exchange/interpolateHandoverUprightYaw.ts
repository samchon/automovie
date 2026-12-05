import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

/**
 * The turn at a second: the first end's before the path, the last instant's
 * after it, linear between instants.
 */
export function interpolateHandoverUprightYaw(
  start: number,
  times: readonly number[],
  turns: readonly number[],
): (t: number) => number {
  const first: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      times.length,
      (index: number): number => times[index]!,
    );
  return (t: number): number => {
    if (t <= start) return turns[0]!;
    const low: number = first(t);
    if (low === times.length) return turns.at(-1)!;
    return (
      turns[low - 1]! +
      ((turns[low]! - turns[low - 1]!) * (t - times[low - 1]!)) /
        (times[low]! - times[low - 1]!)
    );
  };
}
