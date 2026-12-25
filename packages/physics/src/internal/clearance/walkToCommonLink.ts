/**
 * Find the last link that carries two others, or -1 for the world. A link carries
 * itself.
 *
 * @param parents For each link the number of its carrier, smaller than its own.
 */
export function walkToCommonLink(
  parents: readonly number[],
  a: number,
  b: number,
): number {
  let [one, other]: [number, number] = [a, b];
  while (one !== other)
    if (one > other) one = parents[one]!;
    else other = parents[other]!;
  return one;
}
