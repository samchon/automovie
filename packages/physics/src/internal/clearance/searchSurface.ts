import {
  AutoMovieGeometrySeparationOperations as Separation,
  AutoMovieGeometrySurfaceGapOperations,
} from "@automovie/geometry";

import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";
import { carryPoint } from "./carryPoint";
import { readSurfaceTriangle } from "./readSurfaceTriangle";

/**
 * Find the triangle of a surface that is nearest to a convex solid.
 *
 * @param within Give up beyond this distance. It lies above `touch`.
 * @param touch Search no further once they are as near as this.
 * @param work Its `found` receives the separation, from the solid to the surface.
 * @returns The distance, or `Infinity` when none is nearer than `within`.
 */
export function searchSurface(
  core: Separation.ISeparationCore,
  atA: number,
  tree: Float64Array,
  atB: number,
  places: Float64Array,
  within: number,
  touch: number,
  work: IClearanceWorkspace,
  fill: typeof AutoMovieGeometrySurfaceGapOperations.fillSurfaceGapTriangle = AutoMovieGeometrySurfaceGapOperations.fillSurfaceGapTriangle,
): number {
  const { separation, found, point } = work;
  const corners: number = SURFACE_TREE_HEADER + 8 * tree[0]!;
  const low: [number, number, number] = [Infinity, Infinity, Infinity];
  const high: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (let at: number = 0; at < 3 * core.count; at += 3) {
    carryPoint(places, atA, core.vertices, at, atB, point);
    for (let axis: number = 0; axis < 3; ++axis) {
      low[axis] = Math.min(low[axis]!, point[axis]!);
      high[axis] = Math.max(high[axis]!, point[axis]!);
    }
  }
  let least: number = Infinity;
  if (between(0) < within) descend(0);
  return least;

  function descend(node: number): void {
    if (least <= touch) return;
    const from: number = SURFACE_TREE_HEADER + 8 * node;
    const count: number = tree[from + 7]!;
    if (count > 0) {
      const firstIndex: number = tree[from + 6]!;
      for (let i: number = 0; i < count; ++i) {
        const triangle = readSurfaceTriangle(work, tree, corners, firstIndex + i, fill);
        if (
          Separation.separateCores(core, places, atA, triangle, places, atB, Math.min(within, least), separation, found)
        )
          least = found.distance;
      }
      return;
    }
    const second: number = tree[from + 6]!;
    const one: number = between(node + 1), other: number = between(second);
    const [near, far]: [number, number] = one <= other
      ? [node + 1, second]
      : [second, node + 1];
    if (Math.min(one, other) < Math.min(within, least)) descend(near);
    if (Math.max(one, other) < Math.min(within, least)) descend(far);
  }

  /** Least distance of the grown solid from the box of a node. */
  function between(node: number): number {
    const from: number = SURFACE_TREE_HEADER + 8 * node;
    let square: number = 0;
    for (let axis: number = 0; axis < 3; ++axis)
      square +=
        Math.max(tree[from + axis]! - high[axis]!, 0, low[axis]! - tree[from + 3 + axis]!) ** 2;
    return Math.sqrt(square) - core.radius;
  }
}
