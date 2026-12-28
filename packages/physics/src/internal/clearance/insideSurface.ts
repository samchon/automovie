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
): boolean {
  const corners: number = SURFACE_TREE_HEADER + 8 * tree[0]!;
  let inside: boolean = false;
  let top: number = 1;
  stack[0] = 0;
  while (top > 0) {
    const node: number = stack[--top]!;
    const from: number = SURFACE_TREE_HEADER + 8 * node;
    if (
      tree[from + 3]! < x ||
      tree[from + 1]! > y ||
      tree[from + 4]! < y ||
      tree[from + 2]! > z ||
      tree[from + 5]! < z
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
      // Classify each corner once. Either no edges straddle this height
      // or exactly two do, including when a vertex lies at the ray height.
      const ay: number = tree[at + 1]!;
      const by: number = tree[at + 4]!;
      const cy: number = tree[at + 7]!;
      const a: boolean = ay <= y;
      const b: boolean = by <= y;
      const c: boolean = cy <= y;
      const ab: boolean = a !== b && passes(at, at + 3, ay, by, a);
      const bc: boolean = b !== c && passes(at + 3, at + 6, by, cy, b);
      const ca: boolean = c !== a && passes(at + 6, at, cy, ay, c);
      if (ab !== (bc !== ca) && beyond(at)) inside = !inside;
    }
  }
  return inside;

  /** Whether an edge passes above the point, seen along the ray. */
  function passes(
    from: number,
    to: number,
    fromY: number,
    toY: number,
    fromLow: boolean,
  ): boolean {
    const low: number = fromLow ? fromY : toY;
    const high: number = fromLow ? toY : fromY;
    const start: number = tree[(fromLow ? from : to) + 2]!;
    const end: number = tree[(fromLow ? to : from) + 2]!;
    const share: number = (y - low) / (high - low);
    return start + share * (end - start) > z;
  }

  /** Whether the plane of a triangle lies before the point along the ray. */
  function beyond(at: number): boolean {
    const by: number = tree[at +
      4]! -
      tree[at +
      1]!, bz: number = tree[at +
      5]! -
      tree[at +
      2]!, bx: number = tree[at +
      3]! -
      tree[at]!;
    const cy: number = tree[at +
      7]! -
      tree[at +
      1]!, cz: number = tree[at +
      8]! -
      tree[at +
      2]!, cx: number = tree[at +
      6]! -
      tree[at]!;
    const nx: number = by * cz -
      bz * cy, ny: number = bz * cx -
      bx * cz, nz: number = bx * cy -
      by * cx;
    return (nx * (tree[at]! -
      x) +
      ny * (tree[at +
      1]! -
      y) +
      nz * (tree[at +
      2]! -
      z)) * nx >
      0;
  }
}
