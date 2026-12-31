import type { AutoMovieCompilerSide, IAutoMovieSkinTrack } from "@automovie/interface";

/**
 * Index of a solved key or proved hold for the requested side. Otherwise return the
 * negative of one plus the insertion index, also where the drawing extends an endpoint.
 */
export function locateSkinKey(
  { keys }: IAutoMovieSkinTrack,
  second: number,
  side: AutoMovieCompilerSide,
): number {
  let low: number = 0;
  let high: number = keys.length;
  while (low < high) {
    const mid: number = (low + high) >>> 1;
    const time: number = keys[mid]!.second;
    if (time < second || (time === second && side === "right")) low = mid + 1;
    else high = mid;
  }
  const index: number = side === "left" ? low : low - 1;
  if (keys[index]?.second === second) return index;
  const end: number | undefined = keys[low - 1]?.heldUntil;
  if (end !== undefined && (second < end || (second === end && side === "left")))
    return low - 1;
  return -1 - low;
}
