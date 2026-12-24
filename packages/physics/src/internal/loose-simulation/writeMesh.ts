import type { ILooseMesh } from "./ILooseMesh";

/**
 * Write a mesh as numbers: how many follow, and these.
 *
 * They are the counts of its points, cells, sides, laid statements and those that parted it, then the
 * points and the origin of each cell, the origins of each point with their weights, four numbers for each side and
 * both lists of statements.
 */
export function writeMesh(
  { count, cells, parents, points, weights, sides, laid, parted }: ILooseMesh,
): readonly number[] {
  const own: readonly number[] = [
    count,
    cells.length,
    parents.length,
    sides.length,
    laid.length,
    parted.length,
    ...cells,
    ...parents,
    ...points,
    ...weights,
    ...sides.flatMap(({ a, b, second, statement }) => [a, b, second, statement]),
    ...laid,
    ...parted,
  ];
  return [own.length, ...own];
}
