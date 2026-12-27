import type { IBoxTree } from "../loose-simulation/IBoxTree";
import { boundPoints } from "../loose-simulation/boundPoints";
import { buildBoxTree } from "../loose-simulation/buildBoxTree";
import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";
import { encloseSurfaceTree } from "./encloseSurfaceTree";

/**
 * Write a median-split AABB bounding volume hierarchy (leaf size 4 via
 * `buildBoxTree`; Ericson, *Real-Time Collision Detection*, Morgan Kaufmann,
 * 2005, ch. 6) over triangles into one flat array, with their corners behind it.
 *
 * After the {@link SURFACE_TREE_HEADER} each node has eight numbers: the least and
 * the greatest corner of its box, then for a leaf its first triangle and how many
 * it holds, and for a branch the number of its second child and 0. The first child
 * follows its parent. After the nodes stand the corners of all triangles in the
 * order of the leaves, nine numbers each. Without a triangle one empty leaf stands there.
 *
 * @param corners Nine numbers for each triangle.
 */
export function buildSurfaceTree(corners: Float64Array): Float64Array {
  const triangles: readonly (readonly number[])[] = Array.from(
    { length: corners.length / 9 },
    (_, triangle) => [3 * triangle, 3 * triangle + 1, 3 * triangle + 2],
  );
  const { order, nodes, nexts, firsts, counts }: IBoxTree = buildBoxTree(
    boundPoints(
      [corners],
      triangles,
      triangles.map(() => 0),
    ),
  );
  const count: number = Math.max(1, nexts.length);
  const tree: Float64Array = new Float64Array(
    SURFACE_TREE_HEADER + 8 * count + corners.length,
  );
  tree[0] = count;
  tree.fill(Infinity, SURFACE_TREE_HEADER, SURFACE_TREE_HEADER + 3);
  tree.fill(-Infinity, SURFACE_TREE_HEADER + 3, SURFACE_TREE_HEADER + 6);
  for (const [node, first] of firsts.entries()) {
    const at: number = SURFACE_TREE_HEADER + 8 * node;
    tree.set(nodes.subarray(6 * node, 6 * node + 6), at);
    tree[at + 6] = first >= 0 ? first : nexts[node + 1]!;
    tree[at + 7] = counts[node]!;
  }
  encloseSurfaceTree(tree);
  for (const [place, triangle] of order.entries())
    tree.set(corners.subarray(9 * triangle, 9 * triangle + 9), SURFACE_TREE_HEADER + 8 * count + 9 * place);
  return tree;
}
