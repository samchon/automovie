import assert from "node:assert/strict";

import { digest } from "./digest.ts";

/**
 * Read the quarters of a playback and the given instants forward, shuffled and
 * backward, and require one answer for each instant.
 *
 * @returns The digest of the answers in film order.
 */
export function verifySeekOrder(
  read: (time: number) => string,
  duration: number,
  boundaries: readonly number[],
  seed: number,
): string {
  const times: number[] = [...new Set([
    0, duration / 4, duration / 2, 3 * duration / 4, duration,
    ...boundaries.filter((time: number): boolean => time > 0 && time < duration),
  ])].sort((a: number, b: number): number => a - b);
  const expected: string[] = times.map((time: number): string => read(time));
  const shuffled: number[] = times
    .map((_: number, index: number): [string, number] => [digest(`${seed}:${index}`), index])
    .sort(([a]: [string, number], [b]: [string, number]): number => a < b ? -1 : 1)
    .map(([, index]: [string, number]): number => index);
  const backward: number[] = times.flatMap((
    _: number,
    index: number,
  ): number[] =>
    [times.length - 1 - index, times.length - 1 - index]);
  for (const index of [...shuffled, ...backward])
    assert.equal(read(times[index]!), expected[index]);
  return digest(expected);
}
