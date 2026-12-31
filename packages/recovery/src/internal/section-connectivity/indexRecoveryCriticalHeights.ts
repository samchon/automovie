/** Locate the distinct source heights adjacent to each critical vertex. */
export function indexRecoveryCriticalHeights(
  heights: readonly number[],
): IHeightIndex {
  const ends: number[] = [...new Set(heights)].sort(
    (a: number, b: number): number => a - b,
  );
  const places: Map<number, number> = new Map();
  for (const [index, height] of ends.entries()) places.set(height, index);
  return { ends, places };
}

interface IHeightIndex {
  ends: readonly number[];
  places: ReadonlyMap<number, number>;
}
