/**
 * The second of a closed range nearest to the wanted one. A person who drags
 * past the end of a film expects its end.
 *
 * @param range First and last second.
 * @param seconds Wanted second.
 * @returns The second, or the end of the range it lies beyond.
 */
export function clampViewerSecond(
  range: readonly [start: number, end: number],
  seconds: number,
): number {
  if (!Number.isFinite(seconds))
    return seconds === Infinity ? range[1] : range[0];
  return Math.min(Math.max(seconds, range[0]), range[1]);
}
