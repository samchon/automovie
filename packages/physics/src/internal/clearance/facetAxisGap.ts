import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Bound the distance of a triangle from a facet by separation on any of its axes.
 * Both are in the same frame. Stop when the bound already exceeds the query.
 * Subtract the rounding allowance even when the projections nearly cancel.
 */
export function facetAxisGap(
  axes: Float64Array,
  tree: Float64Array,
  at: number,
  limit: number,
  error: number,
): number {
  let gap: number = 0;
  for (let i: number = 0; i < axes.length; i += 5) {
    const x: number = axes[i]!;
    const y: number = axes[i + 1]!;
    const z: number = axes[i + 2]!;
    const a: number = x * tree[at]! + y * tree[at + 1]! + z * tree[at + 2]!;
    const b: number = x * tree[at + 3]! + y * tree[at + 4]! + z * tree[at + 5]!;
    const c: number = x * tree[at + 6]! + y * tree[at + 7]! + z * tree[at + 8]!;
    gap =
      Math.max(gap, Math.min(a, b, c) - axes[i + 4]!, axes[i + 3]! - Math.max(a, b, c));
    if (gap - error > limit) break;
  }
  // Axis projections can overflow to Infinity on extreme coordinates; reject before subtracting error.
  return AutoMovieGeometryMath.overflowsBinary64(gap) ? -Infinity : gap - error;
}
