import type { ILooseMatter } from "./ILooseMatter";

/**
 * Write the mesh of a part as the head of its memory: how many numbers it has, and these.
 *
 * They are the counts of its points, cells, sides, laid statements and those that parted it, then the
 * points and the origin of each cell, the origins of each point with their weights, four numbers for each side and
 * both lists of statements. A mesh that is that of the rig has none.
 */
export function packMesh({ declared, mesh: { count, cells, parents, points, weights, sides, laid, parted } }: ILooseMatter): readonly number[] {
  if (count === declared.rest.length / 3 && sides.length + laid.length + parted.length === 0) return [0];
  const own: readonly number[] = [
    count, cells.length, parents.length, sides.length, laid.length, parted.length,
    ...cells, ...parents, ...points, ...weights, ...sides.flatMap(({ a, b, second, statement }) => [a, b, second, statement]), ...laid, ...parted,
  ];
  return [own.length, ...own];
}
