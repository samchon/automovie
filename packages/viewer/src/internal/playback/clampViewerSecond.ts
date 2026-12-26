/**
 * The second of a closed range nearest to the wanted one. A person who drags
 * past the end of a film expects its end.
 *
 * @param range First and last second.
 * @param seconds Wanted second.
 * @returns The second, or the end of the range it lies beyond.
 * @throws {RangeError} When `seconds` is not finite.
 */
export function clampViewerSecond(
  range: readonly [start: number, end: number],
  seconds: number,
): number {
  if (!Number.isFinite(seconds))
    throw new RangeError(`Second must be finite, got ${seconds}.`);
  return Math.min(Math.max(seconds, range[0]), range[1]);
}
