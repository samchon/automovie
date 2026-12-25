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
): boolean {
  const corners: number = SURFACE_TREE_HEADER + 8 * tree[0]!;
  let inside: boolean = false;
  descend(0);
  return inside;

  function descend(node: number): void {
    const from: number = SURFACE_TREE_HEADER + 8 * node;
    if (
      tree[from +
      3]! < x ||
      tree[from +
      1]! > y ||
      tree[from +
      4]! < y ||
      tree[from +
      2]! > z ||
      tree[from +
      5]! < z
    )
      return;
    const count: number = tree[from + 7]!;
    if (count === 0) {
      descend(node + 1);
      descend(tree[from + 6]!);
      return;
    }
    const first: number = corners + 9 * tree[from + 6]!;
    for (let at: number = first; at < first + 9 * count; at += 9)
      if (
        passes(at, at + 3) !== (passes(at + 3, at + 6) !==
        passes(at + 6, at)) &&
        beyond(at)
      )
        inside = !inside;
  }

  /** Whether an edge passes above the point, seen along the ray. */
  function passes(from: number, to: number): boolean {
    if (tree[from + 1]! <= y === tree[to + 1]! <= y) return false;
    const [low, high]: [number, number] = tree[from + 1]! <= y
      ? [from, to]
      : [to, from];
    const share: number = (y -
      tree[low +
      1]!) /
      (tree[high +
      1]! -
      tree[low +
      1]!);
    return tree[low + 2]! + share * (tree[high + 2]! - tree[low + 2]!) > z;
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
