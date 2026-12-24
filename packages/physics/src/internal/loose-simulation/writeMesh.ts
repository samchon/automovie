import type { ILooseMesh } from "./ILooseMesh";

/**
 * Write a mesh as numbers: how many follow, and these.
 *
 * They are the counts of its points, cells, sides, laid statements and those that parted it, then the
 * points and the origin of each cell, the origins of each point with their weights, five numbers for each side and
 * both lists of statements. The third corner of a side that has two is written as -1.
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
    ...sides.flatMap(({ a, b, c = -1, second, statement }) => [a, b, c, second, statement]),
    ...laid,
    ...parted,
  ];
  return [own.length, ...own];
}
