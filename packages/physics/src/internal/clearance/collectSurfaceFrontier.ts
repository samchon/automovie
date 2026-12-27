import type { ISurfaceFrontier } from "./ISurfaceFrontier";
import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";
import { facetAxisGap } from "./facetAxisGap";
import { facetLowerBound } from "./facetLowerBound";
import { writeFacetAxes } from "./writeFacetAxes";

/**
 * Retain the branches that can decide a facet query until its margin is spent.
 *
 * A separating coordinate bounds the distance to every triangle below a
 * node. Drop unary branches but keep the original split at every fork so
 * changing the order of equal witnesses is impossible. The obstacle and
 * sheet coordinates are in the same stationary frame.
 *
 * @reference Verlet, Computer experiments on classical fluids I, 1967.
 */
export function collectSurfaceFrontier(
  tree: Float64Array,
  corners: Float64Array,
  within: number,
  margin: number,
  previous?: ISurfaceFrontier,
  build: boolean = true,
): ISurfaceFrontier | undefined {
  if (previous?.tree === tree) {
    const left: number = facetLowerBound(previous.reference, corners);
    if (left >= within) {
      const moved: number = previous.reference[0]! - left;
      previous.travel = moved + Number.EPSILON * moved + Number.MIN_VALUE;
      return previous;
    }
  }
  // The predicted next step governs construction only. The reference
  // positions above certify the actual travel, including a return trip.
  if (!build) return undefined;
  const reference: Float64Array = new Float64Array(10);
  reference.set(corners, 1);
  const limit: number = within + margin;
  reference[0] = limit;
  const bounds: Float64Array = new Float64Array(6);
  for (let k: number = 0; k < 3; ++k) {
    const a: number = corners[k]!;
    const b: number = corners[k + 3]!;
    const c: number = corners[k + 6]!;
    const low: number = Math.min(a, b, c) - limit;
    const high: number = Math.max(a, b, c) + limit;
    bounds[k] = low - Math.abs(low) * Number.EPSILON - Number.MIN_VALUE;
    bounds[k + 3] = high + Math.abs(high) * Number.EPSILON + Number.MIN_VALUE;
  }
  const branches: number[] = [];
  const lower: number[] = [];
  const vertices: number = SURFACE_TREE_HEADER + 8 * tree[0]!;
  // Any axis gives a separation certificate. Use the facet normal and
  // three transverse edge normals to reject triangles inside its box.
  const axes: Float64Array = new Float64Array(20);
  writeFacetAxes(corners, axes);
  const root: number | null = visit(0);
  return {
    tree,
    reference,
    root,
    branches: Int32Array.from(branches),
    lower: Float64Array.from(lower),
    travel: 0,
  };

  function visit(node: number): number | null {
    const at: number = SURFACE_TREE_HEADER + 8 * node;
    for (let axis: number = 0; axis < 3; ++axis)
      if (
        tree[at +
        axis]! > bounds[axis +
        3]! ||
        tree[at +
        axis +
        3]! < bounds[axis]!
      )
        return null;
    const count: number = tree[at + 7]!;
    if (count > 0) {
      // Axis components have magnitude at most one. Each dot costs three
      // products and two sums, normalization a norm and division. Include both
      // dots and the interval endpoints even when cancellation is complete.
      let scale: number = limit;
      for (let k: number = 0; k < 6; ++k)
        scale = Math.max(scale, Math.abs(tree[at + k]!), Math.abs(bounds[k]!));
      const error: number = 32 * (Number.EPSILON * scale + Number.MIN_VALUE);
      const first: number = vertices + 9 * tree[at + 6]!;
      const offset: number = lower.length;
      let mask: number = 0;
      for (let i: number = 0; i < count; ++i) {
        const gap: number = facetAxisGap(
          axes,
          tree,
          first + 9 * i,
          limit,
          error,
        );
        lower.push(gap);
        if (!(gap > limit)) mask |= 1 << i;
      }
      if (mask === 0) {
        lower.length = offset;
        return null;
      }
      const index: number = branches.length;
      branches.push(~node, mask, offset);
      return index;
    }
    const left: number | null = visit(node + 1);
    const right: number | null = visit(tree[at + 6]!);
    if (left === null) return right;
    if (right === null) return left;
    const index: number = branches.length;
    branches.push(node, left, right);
    return index;
  }
}
