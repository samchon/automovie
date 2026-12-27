import { AutoMovieGeometrySurfaceTreeOperations } from "@automovie/geometry";

import type { ICrossingBudget } from "./ICrossingBudget";
import type { ICrossingPart } from "./ICrossingPart";

/**
 * Metres of the line along which two surfaces cross.
 *
 * Two triangles cross along one piece of it, whose ends are where an edge of one goes through
 * the other one.
 *
 * @returns The length, or null when the budget ends.
 */
export function measureCrossingLine(
  first: ICrossingPart,
  second: ICrossingPart,
  budget: ICrossingBudget,
): number | null {
  let length: number = 0;
  const ends: number[] = [];
  function cross(one: Float64Array, at: number, other: Float64Array, bt: number): void {
    for (let i: number = 0; i < 3; ++i) {
      const from: number = at + 3 * i;
      const to: number = at + 3 * ((i + 1) % 3);
      const share: number = AutoMovieGeometrySurfaceTreeOperations.crossSegmentTriangle(
        one,
        from,
        to,
        other,
        bt,
      );
      if (share < 0) continue;
      for (let axis: number = 0; axis < 3; ++axis)
        ends.push(one[from + axis]! * (1 - share) + one[to + axis]! * share);
    }
  }
  const complete: boolean = AutoMovieGeometrySurfaceTreeOperations.visitRayHierarchyPairs(
    first.tree,
    second.tree,
    0,
    (k: number, l: number): boolean => {
      if (--budget.left < 0) return false;
      ends.length = 0;
      cross(first.tree.corner, 9 * k, second.tree.corner, 9 * l);
      cross(second.tree.corner, 9 * l, first.tree.corner, 9 * k);
      let farthest: number = 0;
      for (let at: number = 3; at < ends.length; at += 3) {
        const x: number = ends[at]! - ends[0]!;
        const y: number = ends[at + 1]! - ends[1]!;
        const z: number = ends[at + 2]! - ends[2]!;
        farthest = Math.max(farthest, x * x + y * y + z * z);
      }
      length += Math.sqrt(farthest);
      return true;
    },
  );
  return complete ? length : null;
}
