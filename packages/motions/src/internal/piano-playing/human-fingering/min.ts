/**
 * Read the least signed interval, in semitones, that fingers f then g span in
 * a span table: the negated entry for g then f.
 */
export function min(
  table: readonly (readonly number[])[],
  f: number,
  g: number,
): number {
  return -table[g - 1]![f - 1]!;
}
