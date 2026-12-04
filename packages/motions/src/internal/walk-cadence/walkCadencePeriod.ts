/**
 * Read the median interval in seconds between consecutive beats.
 *
 * With an even number of intervals, choose the upper middle one in sorted order.
 * The input contains at least two beats in increasing order.
 */
export function walkCadencePeriod(beats: readonly number[]): number {
  const intervals: number[] = beats
    .slice(1)
    .map((b: number, i: number): number => b - beats[i]!)
    .sort((a: number, b: number): number => a - b);
  return intervals[intervals.length >> 1]!;
}
