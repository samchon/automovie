import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";

/**
 * Whether a point lies below the face of a ground, which is solid all the way down.
 *
 * The walls of the ground stand straight, so they cover nothing seen from above and
 * are left out.
 */
export function belowSurface(
  tree: Float64Array,
  x: number,
  y: number,
  z: number,
  stack: number[] = [],
): boolean {
  const corners: number = SURFACE_TREE_HEADER + 8 * tree[0]!;
  let top: number = 1;
  stack[0] = 0;
  while (top > 0) {
    const node: number = stack[--top]!;
    const from: number = SURFACE_TREE_HEADER + 8 * node;
    if (tree[from + 4]! <= y || misses(from, 0, x) || misses(from, 2, z))
      continue;
    const count: number = tree[from + 7]!;
    if (count === 0) {
      stack[top++] = tree[from + 6]!;
      stack[top++] = node + 1;
      continue;
    }
    const first: number = corners + 9 * tree[from + 6]!;
    for (let at: number = first; at < first + 9 * count; at += 9)
      if (covers(at)) return true;
  }
  return false;

  function misses(from: number, axis: number, value: number): boolean {
    const low: number = tree[from +
      axis]!, high: number = tree[from +
      3 +
      axis]!;
    const rim: number = RIM * (high - low);
    return value < low - rim || value > high + rim;
  }

  /** Whether a triangle stands above the point. */
  function covers(at: number): boolean {
    const bx: number = tree[at +
      3]! -
      tree[at]!, bz: number = tree[at +
      5]! -
      tree[at +
      2]!;
    const cx: number = tree[at +
      6]! -
      tree[at]!, cz: number = tree[at +
      8]! -
      tree[at +
      2]!;
    const area: number = bx * cz - bz * cx;
    if (area === 0) return false;
    const px: number = x - tree[at]!, pz: number = z - tree[at + 2]!;
    const second: number = (px * cz -
      pz * cx) /
      area, third: number = (bx * pz -
      bz * px) /
      area;
    if (second < -RIM || third < -RIM || second + third > 1 + RIM) return false;
    return tree[at +
      1]! + second * (tree[at +
      4]! -
      tree[at +
      1]!) + third * (tree[at +
      7]! -
      tree[at +
      1]!) >
      y;
  }
}

/**
 * Dimensionless barycentric and box-extent rounding margin (`1e-9`, invariant
 * across length units) preventing points on shared triangle edges from dropping
 * between adjacent ground faces.
 */
const RIM: number = 1e-9;
