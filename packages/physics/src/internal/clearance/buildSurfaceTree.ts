import { AutoMovieGeometrySpatialSearchOperations } from "@automovie/geometry";

import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";

/** Triangles that one leaf holds at most. */
const LEAF: number = 4;

/**
 * Build a tree of boxes over triangles, each half with as many triangles as the
 * other along the longest side of its box.
 *
 * After the {@link SURFACE_TREE_HEADER} each node has eight numbers: the least and
 * the greatest corner of its box, then for a leaf its first triangle and how many
 * it holds, and for a branch the number of its second child and 0. The first child
 * follows its parent. After the nodes stand the corners of all triangles in the
 * order of the leaves, nine numbers each.
 *
 * @param corners Nine numbers for each triangle.
 */
export function buildSurfaceTree(corners: Float64Array): Float64Array {
  const triangles: number = corners.length / 9;
  const order: Int32Array = Int32Array.from({ length: triangles }, (_, triangle) => triangle);
  const nodes: number[] = [];
  split(0, triangles);
  const tree: Float64Array = new Float64Array(SURFACE_TREE_HEADER + nodes.length + corners.length);
  tree[0] = nodes.length / 8;
  let square: number = 0;
  for (let axis: number = 0; axis < 3; ++axis) {
    tree[1 + axis] = (nodes[axis]! + nodes[3 + axis]!) / 2;
    square += ((nodes[3 + axis]! - nodes[axis]!) / 2) ** 2;
  }
  tree[4] = Math.sqrt(square);
  tree.set(nodes, SURFACE_TREE_HEADER);
  for (const [place, triangle] of order.entries())
    tree.set(corners.subarray(9 * triangle, 9 * triangle + 9), SURFACE_TREE_HEADER + nodes.length + 9 * place);
  return tree;

  function split(from: number, to: number): void {
    const node: number = nodes.length;
    const low: [number, number, number] = [Infinity, Infinity, Infinity];
    const high: [number, number, number] = [-Infinity, -Infinity, -Infinity];
    for (let place: number = from; place < to; ++place)
      for (let corner: number = 0; corner < 9; ++corner) {
        const axis: number = corner % 3;
        const value: number = corners[9 * order[place]! + corner]!;
        low[axis] = Math.min(low[axis]!, value);
        high[axis] = Math.max(high[axis]!, value);
      }
    nodes.push(...low, ...high, from, to - from);
    if (to - from <= LEAF) return;
    let longest: number = 0;
    for (let axis: number = 1; axis < 3; ++axis)
      if (high[axis]! - low[axis]! > high[longest]! - low[longest]!) longest = axis;
    const middle: number = (from + to) >> 1;
    AutoMovieGeometrySpatialSearchOperations.partitionMeshOrdinals(order, middle, from, to - 1, (a, b) =>
      across(a, longest) - across(b, longest) || a - b);
    split(from, middle);
    nodes[node + 6] = nodes.length / 8;
    nodes[node + 7] = 0;
    split(middle, to);
  }

  function across(triangle: number, axis: number): number {
    return corners[9 * triangle + axis]! + corners[9 * triangle + 3 + axis]! + corners[9 * triangle + 6 + axis]!;
  }
}
