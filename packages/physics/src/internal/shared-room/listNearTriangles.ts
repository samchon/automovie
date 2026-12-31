import type { AutoMovieGeometrySpatialSearchOperations } from "@automovie/geometry";

/**
 * List the triangles of a tree whose boxes come within a distance of a box along each axis.
 *
 * @param box Least and greatest corner.
 * @returns Their places in the order of the tree.
 */
export function listNearTriangles(
  tree: AutoMovieGeometrySpatialSearchOperations.IRayHierarchy,
  box: ArrayLike<number>,
  distance: number,
): readonly number[] {
  const found: number[] = [];
  const open: number[] = [0];
  function isNear(least: (axis: number) => number, greatest: (axis: number) => number): boolean {
    for (let axis: number = 0; axis < 3; ++axis)
      if (least(axis) - box[axis + 3]! > distance || box[axis]! - greatest(axis) > distance)
        return false;
    return true;
  }
  while (open.length !== 0) {
    const node: number = open.pop()!;
    if (
      !isNear(
        (axis: number): number => tree.box[6 * node + axis]!,
        (axis: number): number => tree.box[6 * node + axis + 3]!,
      )
    )
      continue;
    if (tree.leftChild[node]! >= 0) {
      open.push(tree.rightChild[node]!, tree.leftChild[node]!);
      continue;
    }
    const end: number = tree.first[node]! + tree.span[node]!;
    for (let k: number = tree.first[node]!; k < end; ++k) {
      const at = (corner: number, axis: number): number => tree.corner[9 * k + 3 * corner + axis]!;
      if (
        isNear(
          (axis: number): number => Math.min(at(0, axis), at(1, axis), at(2, axis)),
          (axis: number): number => Math.max(at(0, axis), at(1, axis), at(2, axis)),
        )
      )
        found.push(k);
    }
  }
  return found;
}
