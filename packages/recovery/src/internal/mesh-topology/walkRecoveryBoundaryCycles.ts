/**
 * Follow the border edges of an oriented mesh into closed cycles.
 *
 * @param successor The end of the border edge that starts at each vertex.
 * @returns One cycle per border, each from its earliest listed vertex, or null
 *   when a border ends or two borders meet.
 */
export function walkRecoveryBoundaryCycles(
  successor: ReadonlyMap<number, number>,
): number[][] | null {
  const cycles: number[][] = [],
    visited: Set<number> = new Set();
  for (const first of successor.keys()) {
    if (visited.has(first)) continue;
    const cycle: number[] = [];
    let at: number | undefined = first;
    do {
      if (at === undefined || visited.has(at)) return null;
      visited.add(at);
      cycle.push(at);
      at = successor.get(at);
    } while (at !== first);
    cycles.push(cycle);
  }
  return cycles;
}
