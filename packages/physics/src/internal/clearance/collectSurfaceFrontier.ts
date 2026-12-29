import type { IClearanceWorkspace } from "./IClearanceWorkspace";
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
  work?: Pick<IClearanceWorkspace, "surfaceStack" | "surfacePoint" | "facetAxes">,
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
  const stack: number[] = work?.surfaceStack ?? [];
  const bounds: Float64Array = work?.surfacePoint ?? new Float64Array(6);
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
  const axes: Float64Array = work?.facetAxes ?? new Float64Array(20);
  writeFacetAxes(corners, axes);
  // Iterative post-order traversal matching recursive branch/lower emission order exactly.
  let top: number = 0;
  let lastResult: number = -1;
  enter(0);
  while (top > 0) {
    const node: number = stack[top - 3]!;
    const phase: number = stack[top - 2]!;
    const at: number = SURFACE_TREE_HEADER + 8 * node;
    if (phase === 0) {
      if (
        tree[at]! > bounds[3]! ||
        tree[at + 3]! < bounds[0]! ||
        tree[at + 1]! > bounds[4]! ||
        tree[at + 4]! < bounds[1]! ||
        tree[at + 2]! > bounds[5]! ||
        tree[at + 5]! < bounds[2]!
      ) {
        top -= 3;
        lastResult = -1;
        continue;
      }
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
          if (gap <= limit) mask |= 1 << i;
        }
        top -= 3;
        if (mask === 0) {
          lower.length = offset;
          lastResult = -1;
        } else {
          const index: number = branches.length;
          branches.push(~node, mask, offset);
          lastResult = index;
        }
        continue;
      }
      stack[top - 2] = 1;
      enter(node + 1);
      continue;
    }
    if (phase === 1) {
      stack[top - 1] = lastResult;
      stack[top - 2] = 2;
      enter(tree[at + 6]!);
      continue;
    }
    const left: number = stack[top - 1]!;
    const right: number = lastResult;
    top -= 3;
    if (left < 0) lastResult = right;
    else if (right < 0) lastResult = left;
    else {
      const index: number = branches.length;
      branches.push(node, left, right);
      lastResult = index;
    }
  }
  const root: number | null = lastResult < 0 ? null : lastResult;
  return {
    tree,
    reference,
    root,
    branches: Int32Array.from(branches),
    lower: Float64Array.from(lower),
    travel: 0,
  };

  function enter(node: number): void {
    stack[top++] = node;
    stack[top++] = 0;
    // The left result is written only on the way back from the first child.
    ++top;
  }
}
