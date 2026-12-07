import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

/**
 * The last index i at most `last` whose value is at or below x, over ascending
 * values.
 * Parameter values: The ascending values.
 * Parameter last: The greatest index returned.
 * Returns: The reader of the index from the value sought, 0 when every value is
 * above it.
 */
export function prepareHumanLastAtOrBelow(
  values: readonly number[],
  last: number,
): (x: number) => number {
  const after: (t: number) => number = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
    last + 1,
    (index: number): number => values[index]!,
  );
  return (x: number): number => Math.max(0, after(x) - 1);
}
