import { test_engine_geometry_signed_mesh_pruning as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_signed_mesh_pruning.test";

/**
 * The bounding-box hierarchy of `createSignedMeshQuery`, including the
 * per-triangle box test inside a leaf, returns the distance an exhaustive
 * search over every triangle finds, and reports a triangle that attains it.
 *
 * Mesh: a 4 x 4 x 2 voxel slab, well over one leaf of triangles.
 *
 * Scenarios:
 *
 * 1. A lattice of points outside, on the near side of and inside the surface (x
 *    and y from -1.5 to 5.5, z from -1.5 to 3.5, step 0.7): each distance
 *    equals the exhaustive minimum of an independent closest-point routine, and
 *    the triangle the query names lies at that same minimum.
 * 2. A walk of 60 points along a line, which keeps the previous feature as the
 *    starting bound, agrees as well.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names exhaustive comparison, hierarchy and leaf pruning, reported ordinal and retained starting bound.
 * @evidence contracts/development/testing.md#behavioral-verification Queries a voxel slab on a fixed lattice and a continuous walk, then checks distances and named triangles against exhaustive closest-point calculations.
 * @evidence contracts/development/testing.md#independent-expectations Scanning every independent triangle result gives the true minimum. The returned triangle must itself attain it, including when a previous hit seeds the search.
 */
export function test_engine_geometry_signed_mesh_pruning(): void {
  verify();
}
