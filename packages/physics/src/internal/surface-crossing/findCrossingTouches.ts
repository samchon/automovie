import { AutoMovieGeometrySurfaceTreeOperations } from "@automovie/geometry";

import { lowerSum } from "../clearance/lowerSum";
import { prepareTriangleGap } from "../surface-gap/prepareTriangleGap";
import type { ICrossingDirection } from "./ICrossingDirection";
import type { ICrossingPart } from "./ICrossingPart";
import type { ICrossingTouches } from "./ICrossingTouches";

/**
 * Find where the errors of a pair can change how often an edge changes the side of the other
 * surface.
 *
 * That number changes only when an end of the edge passes through the surface or the edge passes
 * one of its rims. Neither happens where the two lie farther apart than the errors move them. An
 * edge that only grazes the surface goes through it and comes back, which changes no side.
 *
 * @returns Null when the budget ends.
 */
export function findCrossingTouches({
  mover,
  holder,
  record,
  budget,
}: ICrossingDirection): ICrossingTouches | null {
  const { error }: typeof record = record;
  const touching: Set<number> = new Set();
  const passing: Set<number> = new Set();
  const asked: Set<number> = new Set();
  const rims: ReadonlySet<number> = new Set(holder.rims);
  const gap: ReturnType<typeof prepareTriangleGap> = prepareTriangleGap();
  const one: Float64Array = new Float64Array(9);
  const other: Float64Array = new Float64Array(9);
  const complete: boolean = AutoMovieGeometrySurfaceTreeOperations.visitRayHierarchyPairs(
    mover.tree,
    holder.tree,
    error,
    (k: number, l: number): boolean => {
      if (--budget.left < 0) return false;
      const own: number = 3 * mover.tree.order[k]!;
      const held: number = 3 * holder.tree.order[l]!;
      for (let i: number = 0; i < 3; ++i) {
        const vertex: number = mover.indices[own + i]!;
        const at: number = 9 * k + 3 * i;
        if (asked.has(vertex) || isBeside(mover.tree.corner, at, holder.tree.corner, 9 * l, error))
          continue;
        asked.add(vertex);
        if (--budget.left < 0) return false;
        const near = holder.nearest(mover.positions.subarray(3 * vertex, 3 * vertex + 3), {
          enough: error,
        })!;
        if (lowerSum(near.distance, -near.error) <= error) touching.add(vertex);
      }
      for (let j: number = 0; j < 3; ++j) {
        const rim: number = holder.owned[held + j]!;
        if (rim === -1 || !rims.has(rim)) continue;
        writeEdge(holder, rim, other);
        for (let i: number = 0; i < 3; ++i) {
          const edge: number = mover.owned[own + i]!;
          if (edge === -1 || passing.has(edge)) continue;
          writeEdge(mover, edge, one);
          if (!apart(one, other, error) && gap(one, other, false) <= error) passing.add(edge);
        }
      }
      return true;
    },
  );
  return complete ? { touching, passing } : null;
}

/** A coordinate can separate two edges even when the nearest direction loses that gap. */
function apart(one: Float64Array, other: Float64Array, reach: number): boolean {
  for (let axis: number = 0; axis < 3; ++axis) {
    const a = one[axis]!, b = one[axis + 3]!;
    const c = other[axis]!, d = other[axis + 3]!;
    if (Math.min(a, b) - Math.max(c, d) > reach || Math.min(c, d) - Math.max(a, b) > reach)
      return true;
  }
  return false;
}

/** Whether a corner lies farther than a distance beside the box of a triangle. */
function isBeside(
  points: Float64Array,
  at: number,
  corner: Float64Array,
  bt: number,
  reach: number,
): boolean {
  for (let axis: number = 0; axis < 3; ++axis) {
    const point: number = points[at + axis]!;
    const a: number = corner[bt + axis]!;
    const b: number = corner[bt + axis + 3]!;
    const c: number = corner[bt + axis + 6]!;
    if (point - Math.max(a, b, c) > reach || Math.min(a, b, c) - point > reach) return true;
  }
  return false;
}

/** Write an edge as a triangle whose last two corners are one. */
function writeEdge({ edges, positions }: ICrossingPart, edge: number, out: Float64Array): void {
  for (let i: number = 0; i < 3; ++i) {
    const from: number = 3 * edges[2 * edge + Math.min(i, 1)]!;
    for (let axis: number = 0; axis < 3; ++axis) out[3 * i + axis] = positions[from + axis]!;
  }
}
