import { AutoMovieGeometryTriangleGeometryOperations } from "@automovie/geometry";

import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";

/**
 * Whether a point lies in the volume of a closed surface in the same frame,
 * using a half-open ray-parity test along `+x` (Haines, *Point in Polygon
 * Strategies*, Graphics Gems IV, 1994; O'Rourke, *Computational Geometry in C*,
 * 2nd ed., ch. 7).
 *
 * Seen along the ray, a triangle holds the point when an odd number of its
 * edges pass above it, and an edge counts at its lower end and not at its upper
 * one. Two triangles read their common edge from the same two corners, so a ray
 * through an edge or a corner is counted right.
 */
export function insideSurface(
  tree: Float64Array,
  x: number,
  y: number,
  z: number,
  stack: number[] = [],
  /** A ray whose exact origin lies within the supplied coordinate error. */
  ray?: { readonly error: number; readonly crosses: (at: number) => boolean },
): boolean {
  const corners: number = SURFACE_TREE_HEADER + 8 * tree[0]!;
  const error = ray?.error ?? 0;
  let inside: boolean = false;
  let top: number = 1;
  stack[0] = 0;
  while (top > 0) {
    const node: number = stack[--top]!;
    const from: number = SURFACE_TREE_HEADER + 8 * node;
    if (
      tree[from + 3]! < x - error ||
      tree[from + 1]! > y + error ||
      tree[from + 4]! < y - error ||
      tree[from + 2]! > z + error ||
      tree[from + 5]! < z - error
    )
      continue;
    const count: number = tree[from + 7]!;
    if (count === 0) {
      stack[top++] = tree[from + 6]!;
      stack[top++] = node + 1;
      continue;
    }
    const first: number = corners + 9 * tree[from + 6]!;
    for (let at: number = first; at < first + 9 * count; at += 9) {
      const crosses = ray
        ? ray.crosses(at)
        : AutoMovieGeometryTriangleGeometryOperations.crossesTriangle(tree, at, x, y, z);
      if (crosses) inside = !inside;
    }
  }
  return inside;
}
