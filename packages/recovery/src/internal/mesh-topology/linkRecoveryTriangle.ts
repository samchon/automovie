/**
 * Add one triangle to the links of its three corners.
 *
 * The link of a corner is the graph of the edges that its faces turn towards
 * it. A face that uses one address twice enters it as it stands, so the link
 * is then no circle and no path.
 *
 * @param linkOf The link of a corner, owned and created by the caller.
 * @param triangle The addresses of the three corners.
 * @returns Whether a face with the same three corners was there already, in
 *   any turn.
 */
export function linkRecoveryTriangle(
  linkOf: (vertex: number) => Map<number, Set<number>>,
  triangle: readonly number[],
): boolean {
  const [a, b, c]: readonly number[] = triangle;
  const repeated: boolean = linkOf(a!).get(b!)?.has(c!) ?? false;
  for (let corner: number = 0; corner < 3; corner++) {
    const link: Map<number, Set<number>> = linkOf(triangle[corner]!);
    const next: number = triangle[(corner + 1) % 3]!,
      opposite: number = triangle[(corner + 2) % 3]!;
    for (const [from, to] of [
      [next, opposite],
      [opposite, next],
    ] as const) {
      const ends: Set<number> = link.get(from) ?? new Set();
      ends.add(to);
      link.set(from, ends);
    }
  }
  return repeated;
}
