import {
  AutoMovieGeometryMeshQueryHierarchyOperations,
  AutoMovieGeometryMeshRayQueryOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieMeshQueryHierarchy,
  IAutoMovieSpatialQueryEntry,
} from "@automovie/interface";

import type { IInspectionRaySurface } from "./IInspectionRaySurface";
import type { IInspectionRayTraversal } from "./IInspectionRayTraversal";
import { queryEntry } from "./queryEntry";

/** Index frozen posed boxes once, independently of the scene graph. */
export function prepareInspectionRayTraversal<T extends Pick<IInspectionRaySurface, "positions">>(
  surfaces: readonly T[],
): IInspectionRayTraversal<T> {
  if (surfaces.length === 1)
    return (
      _origin: readonly number[],
      _direction: readonly number[],
      maximum: number,
      _minimum: number | undefined,
      visit: (surface: T, far: number) => number | null,
    ): boolean =>
      visit(surfaces[0]!, maximum) === null;
  const entries: IAutoMovieSpatialQueryEntry[] = surfaces.map(
    (surface: T, ordinal: number): IAutoMovieSpatialQueryEntry => {
      const low: number[] = [Infinity, Infinity, Infinity];
      const high: number[] = [-Infinity, -Infinity, -Infinity];
      const positions: number[] = surface.positions;
      for (let i: number = 0; i < positions.length; i += 3)
        for (let axis: number = 0; axis < 3; ++axis) {
          const value: number = positions[i + axis]!;
          if (value < low[axis]!) low[axis] = value;
          if (value > high[axis]!) high[axis] = value;
        }
      return queryEntry(ordinal, low, high);
    },
  );
  const tree: IAutoMovieMeshQueryHierarchy<IAutoMovieSpatialQueryEntry> =
    AutoMovieGeometryMeshQueryHierarchyOperations.buildMeshQueryHierarchy(
      entries,
    );
  return function traverse(
    origin: readonly number[],
    direction: readonly number[],
    maximum: number,
    minimum: number | undefined,
    visit: (surface: T, far: number) => number | null,
  ): boolean {
    const entry: (
      low: readonly number[],
      high: readonly number[],
    ) => number | null =
      AutoMovieGeometryMeshRayQueryOperations.prepareBoxRay(
        origin,
        direction,
        maximum,
        minimum,
      ).entry;
    let far: number = maximum;
    // One reusable scratch pair for a leaf (at most twelve boxes). It is
    // local to this read so a callback cannot invalidate an outer traversal.
    const distances: number[] = [];
    const ordinals: number[] = [];
    function walk(
      node: IAutoMovieMeshQueryHierarchy<IAutoMovieSpatialQueryEntry>,
    ): boolean {
      if (node.type === "branch") {
        const a: number | null = entry(node.left.low, node.left.high);
        const b: number | null = entry(node.right.low, node.right.high);
        if (a === null || a > far)
          return b !== null &&
          b <= far &&
          walk(node.right);
        if (b === null || b > far) return walk(node.left);
        return a <= b
          ? walk(node.left) || (b <= far && walk(node.right))
          : walk(node.right) || (a <= far && walk(node.left));
      }
      let count: number = 0;
      for (const candidate of node.triangles) {
        const near: number | null = entry(candidate.low, candidate.high);
        if (near === null || near > far) continue;
        let i: number = count++;
        while (i > 0 && distances[i - 1]! > near) {
          distances[i] = distances[i - 1]!;
          ordinals[i] = ordinals[i - 1]!;
          --i;
        }
        distances[i] = near;
        ordinals[i] = candidate.ordinal;
      }
      for (let i: number = 0; i < count && distances[i]! <= far; ++i) {
        const next: number | null = visit(surfaces[ordinals[i]!]!, far);
        if (next === null) return true;
        far = next;
      }
      return false;
    }
    return walk(tree);
  };
}
