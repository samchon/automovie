import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IBoxTree } from "../loose-simulation/IBoxTree";
import { buildBoxTree } from "../loose-simulation/buildBoxTree";
import type { IIndexedCorners } from "./IIndexedCorners";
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
export function buildSurfaceTree(corners: IIndexedCorners): IIndexedCorners {
  const triCount: number = corners.length / 9;
  const boxes: Float64Array = new Float64Array(6 * triCount);
  for (let t: number = 0; t < triCount; ++t) {
    const c: number = 9 * t;
    const x0: number = corners[c]!;
    const y0: number = corners[c + 1]!;
    const z0: number = corners[c + 2]!;
    const x1: number = corners[c + 3]!;
    const y1: number = corners[c + 4]!;
    const z1: number = corners[c + 5]!;
    const x2: number = corners[c + 6]!;
    const y2: number = corners[c + 7]!;
    const z2: number = corners[c + 8]!;
    const b: number = 6 * t;
    boxes[b] = x0 < x1 ? (x0 < x2 ? x0 : x2) : (x1 < x2 ? x1 : x2);
    boxes[b + 1] = y0 < y1 ? (y0 < y2 ? y0 : y2) : (y1 < y2 ? y1 : y2);
    boxes[b + 2] = z0 < z1 ? (z0 < z2 ? z0 : z2) : (z1 < z2 ? z1 : z2);
    boxes[b + 3] = x0 > x1 ? (x0 > x2 ? x0 : x2) : (x1 > x2 ? x1 : x2);
    boxes[b + 4] = y0 > y1 ? (y0 > y2 ? y0 : y2) : (y1 > y2 ? y1 : y2);
    boxes[b + 5] = z0 > z1 ? (z0 > z2 ? z0 : z2) : (z1 > z2 ? z1 : z2);
    // Turned coordinates were rounded once from the original grid.
    // Include both rounding directions in every pruning and motion box.
    if (corners.source) for (let axis = 0; axis < 6; ++axis)
      boxes[b + axis] = AutoMovieGeometryMath.adjacentFloat64(boxes[b + axis]!, axis >= 3);
  }
  const { order, nodes, nexts, firsts, counts }: IBoxTree = buildBoxTree(boxes);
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
  const { source } = corners;
  return source ? Object.assign(tree, {
    source: Uint32Array.from(order, (i) => source[i]!),
    ...(corners.mesh && { mesh: corners.mesh }),
  }) : tree;
}
