/** Read the greatest interval, in semitones, fingers f then g span in a span table. */
export function max(
  table: readonly (readonly number[])[],
  f: number,
  g: number,
): number {
  return table[f - 1]![g - 1]!;
}
