import { AutoMovieGeometryMeshQueryHierarchyOperations } from "@automovie/geometry";
import * as THREE from "three";

import type { ICollisionTriangleSurface } from "./ICollisionTriangleSurface";
import type { IHierarchy } from "./IHierarchy";
import type { INearestSurfaceTriangle } from "./INearestSurfaceTriangle";

/**
 * Nearest-first branch-and-bound distance from a point to a posed triangle
 * hierarchy, up to an optional squared-distance cutoff.
 *
 * Mirrors FCL `MeshDistanceTraversalNode` (`ae86ecd`,
 * `include/fcl/narrowphase/detail/traversal/distance/mesh_distance_traversal_node-inl.h`,
 * BSD-3-Clause): visits the nearer child box first and prunes any node or leaf
 * triangle whose box squared distance exceeds the running best. Ties break by
 * smallest triangle ordinal so the winning triangle matches a linear scan in
 * submitted order.
 *
 * @reference [FCL](https://github.com/flexible-collision-library/fcl): the distance
 * traversal of a hierarchy
 */
export function nearestSurfaceTriangle(
  surface: ICollisionTriangleSurface,
  hierarchy: IHierarchy,
  point: THREE.Vector3,
  maxDistanceSq: number = Infinity,
): INearestSurfaceTriangle {
  const { triangles, values } = surface;
  const query: readonly [number, number, number] = [point.x, point.y, point.z];
  const triangle: THREE.Triangle = new THREE.Triangle();
  const closest: THREE.Vector3 = new THREE.Vector3();
  let bestSq: number = maxDistanceSq;
  let bestOrdinal: number = Infinity;
  let owner: number = -1;

  function visit(node: IHierarchy, nodeDistSq: number): void {
    if (nodeDistSq > bestSq) return;
    if (node.type === "leaf") {
      for (const entry of node.triangles) {
        if (
          AutoMovieGeometryMeshQueryHierarchyOperations.boundMeshQueryPoint(entry, query, bestSq) >
          bestSq
        )
          continue;
        const ordinal: number = entry.ordinal;
        const i: number = ordinal * 3;
        triangle.set(
          values[triangles[i]!]!,
          values[triangles[i + 1]!]!,
          values[triangles[i + 2]!]!,
        );
        const gapSq: number = triangle
          .closestPointToPoint(point, closest)
          .distanceToSquared(point);
        if (
          gapSq < bestSq ||
          (gapSq === bestSq && ordinal < bestOrdinal)
        ) {
          bestSq = gapSq;
          bestOrdinal = ordinal;
          owner = triangles[i]!;
        }
      }
      return;
    }
    const leftDistSq: number = AutoMovieGeometryMeshQueryHierarchyOperations.boundMeshQueryPoint(
      node.left,
      query,
      bestSq,
    );
    const rightDistSq: number = AutoMovieGeometryMeshQueryHierarchyOperations.boundMeshQueryPoint(
      node.right,
      query,
      bestSq,
    );
    if (leftDistSq <= rightDistSq) {
      visit(node.left, leftDistSq);
      visit(node.right, rightDistSq);
    } else {
      visit(node.right, rightDistSq);
      visit(node.left, leftDistSq);
    }
  }

  visit(
    hierarchy,
    AutoMovieGeometryMeshQueryHierarchyOperations.boundMeshQueryPoint(
      hierarchy,
      query,
      bestSq,
    ),
  );
  return {
    nearest: owner < 0 ? Infinity : Math.sqrt(bestSq),
    owner,
    ordinal: owner < 0 ? -1 : bestOrdinal,
  };
}
