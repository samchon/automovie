import {
  AutoMovieGeometryMath,
  AutoMovieGeometryTriangleGeometryOperations,
} from "@automovie/geometry";

import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";

/**
 * Find the point of a surface that is nearest to a point in the same frame. Of two
 * equally near ones the first in the order of the tree counts.
 *
 * @param weights Three numbers of scratch.
 * @param out Receives the point, then its triangle normal only at zero distance.
 * @param within Give up beyond this distance.
 * @param deeperThan A signed probe cannot win if any triangle is this close.
 * @returns The distance, or `Infinity` without writing when either limit excludes it.
 */
export function nearestSurfacePoint(
  tree: Float64Array,
  x: number,
  y: number,
  z: number,
  weights: Float64Array,
  out: Float64Array,
  within: number = Infinity,
  deeperThan: number = -Infinity,
): number {
  const corners: number = SURFACE_TREE_HEADER + 8 * tree[0]!;
  const deeperThanSq: number = deeperThan >= 0 ? deeperThan * deeperThan : -1;
  let least: number = within * within;
  let nearest: number = -1;
  let a: number = 0;
  let b: number = 0;
  let c: number = 0;
  const nodeStack: number[] = [0];
  const distStack: number[] = [0];
  while (nodeStack.length > 0) {
    const node: number = nodeStack.pop()!;
    const dist: number = distStack.pop()!;
    if (dist > least) continue;
    const from: number = SURFACE_TREE_HEADER + 8 * node;
    const count: number = tree[from + 7]!;
    if (count > 0) {
      const first: number = corners + 9 * tree[from + 6]!;
      for (
        let triangle: number = first;
        triangle < first + 9 * count;
        triangle += 9
      ) {
        const square: number = AutoMovieGeometryTriangleGeometryOperations.closestPointOnTriangle(
          x,
          y,
          z,
          tree[triangle]!,
          tree[triangle + 1]!,
          tree[triangle + 2]!,
          tree[triangle + 3]!,
          tree[triangle + 4]!,
          tree[triangle + 5]!,
          tree[triangle + 6]!,
          tree[triangle + 7]!,
          tree[triangle + 8]!,
          weights,
        );
        if (square < least || (square === least && triangle < nearest)) {
          if (deeperThanSq >= 0 && square <= deeperThanSq) {
            return Infinity;
          }
          least = square;
          nearest = triangle;
          a = weights[0]!;
          b = weights[1]!;
          c = weights[2]!;
        }
      }
      continue;
    }
    const second: number = tree[from + 6]!;
    const one: number = outside(node + 1);
    const other: number = outside(second);
    if (one <= other) {
      if (other <= least) {
        nodeStack.push(second);
        distStack.push(other);
      }
      if (one <= least) {
        nodeStack.push(node + 1);
        distStack.push(one);
      }
    } else {
      if (one <= least) {
        nodeStack.push(node + 1);
        distStack.push(one);
      }
      if (other <= least) {
        nodeStack.push(second);
        distStack.push(other);
      }
    }
  }
  if (nearest < 0) return Infinity;
  const at: number = nearest;
  for (let axis: number = 0; axis < 3; ++axis)
    out[axis] =
      a * tree[at +
      axis]! + b * tree[at +
      3 +
      axis]! + c * tree[at +
      6 +
      axis]!;
  if (least > 0) return Math.sqrt(least);
  const bx: number = tree[at +
    3]! -
    tree[at]!, by: number = tree[at +
    4]! -
    tree[at +
    1]!, bz: number = tree[at +
    5]! -
    tree[at +
    2]!;
  const cx: number = tree[at +
    6]! -
    tree[at]!, cy: number = tree[at +
    7]! -
    tree[at +
    1]!, cz: number = tree[at +
    8]! -
    tree[at +
    2]!;
  const nx: number = by * cz -
    bz * cy, ny: number = bz * cx -
    bx * cz, nz: number = bx * cy -
    by * cx;
  const length: number = AutoMovieGeometryMath.hypot(nx, ny, nz);
  out[3] = nx / length;
  out[4] = ny / length;
  out[5] = nz / length;
  return Math.sqrt(least);

  /** Squared distance of the point from the box of a node. */
  function outside(node: number): number {
    const from: number = SURFACE_TREE_HEADER + 8 * node;
    const dx: number = Math.max(tree[from]! - x, 0, x - tree[from + 3]!);
    const dy: number = Math.max(tree[from + 1]! - y, 0, y - tree[from + 4]!);
    const dz: number = Math.max(tree[from + 2]! - z, 0, z - tree[from + 5]!);
    return dx * dx + dy * dy + dz * dz;
  }
}
