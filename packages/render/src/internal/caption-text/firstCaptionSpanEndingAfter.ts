import type { IAutoMovieCaptionEntry } from "@automovie/interface";

/**
 * Index of the first span whose exclusive end exceeds `frame`, by bisection.
 */
export function firstCaptionSpanEndingAfter(
  entries: readonly Pick<IAutoMovieCaptionEntry, "frameEnd">[],
  frame: number,
): number {
  let low: number = 0;
  let high: number = entries.length;
  while (low < high) {
    const middle: number = (low + high) >>> 1;
    if (entries[middle]!.frameEnd > frame) high = middle;
    else low = middle + 1;
  }
  return low;
}
