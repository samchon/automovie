import {
  AutoMovieGeometryMath,
  type AutoMovieGeometrySeparationOperations,
} from "@automovie/geometry";

import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";

/**
 * Lay a ball around all solids of a link. Its centre is the middle of the box around
 * them, and its radius reaches the furthest point.
 *
 * A ground has no end below, so a link that has one gets an infinite radius. A link
 * without a solid keeps the radius 0.
 *
 * @param out Receives the centre and the radius.
 */
export function encloseLink(
  cores: readonly (AutoMovieGeometrySeparationOperations.ISeparationCore | null)[],
  trees: readonly (Float64Array | null)[],
  out: Float64Array,
): void {
  const parts: (readonly [points: Float64Array, radius: number])[] = [];
  for (const [number, core] of cores.entries()) {
    const tree: Float64Array | null = trees[number]!;
    if (core !== null) parts.push([core.vertices, core.radius]);
    else if (tree !== null)
      parts.push([tree.subarray(SURFACE_TREE_HEADER + 8 * tree[0]!), 0]);
    else {
      out[3] = Infinity;
      return;
    }
  }
  if (parts.length === 0) return;
  const low: [number, number, number] = [Infinity, Infinity, Infinity];
  const high: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (const [points, radius] of parts)
    for (const [at, value] of points.entries()) {
      low[at % 3] = Math.min(low[at % 3]!, value - radius);
      high[at % 3] = Math.max(high[at % 3]!, value + radius);
    }
  for (let axis: number = 0; axis < 3; ++axis)
    out[axis] = (low[axis]! +
    high[axis]!) / 2;
  let reach: number = 0;
  for (const [points, radius] of parts)
    for (let at: number = 0; at < points.length; at += 3)
      reach =
        Math.max(reach, radius + AutoMovieGeometryMath.hypot(points[at]! - out[0]!, points[at + 1]! - out[1]!, points[at + 2]! - out[2]!));
  out[3] = reach;
}
