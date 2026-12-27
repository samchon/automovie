import type { IRecoveryLevelContour } from "./IRecoveryLevelContour";

/**
 * Find the points of a height where the curves below and above it part.
 *
 * Between two such points every curve that comes by runs along the same line.
 * The end of an open curve is such a point.
 *
 * @param contours All curves of one height, from both sides, and the border
 *   lines in its plane.
 * @returns The numbers of the points.
 */
export function findRecoveryLevelJunctions(
  contours: readonly IRecoveryLevelContour[],
): Set<number> {
  const neighbours: Map<number, Set<number>> = new Map();
  function meet(node: number, other: number): void {
    const known: Set<number> | undefined = neighbours.get(node);
    if (known === undefined) neighbours.set(node, new Set([other]));
    else known.add(other);
  }
  for (const { closed, nodes } of contours)
    for (let i: number = 0; i + (closed ? 0 : 1) < nodes.length; i++) {
      const next: number = nodes[(i + 1) % nodes.length]!;
      meet(nodes[i]!, next);
      meet(next, nodes[i]!);
    }
  const junctions: Set<number> = new Set(
    contours.flatMap(({ closed, nodes }: IRecoveryLevelContour): number[] =>
      closed ? [] : [nodes[0]!, nodes[nodes.length - 1]!],
    ),
  );
  for (const [node, known] of neighbours)
    if (known.size !== 2) junctions.add(node);
  return junctions;
}
