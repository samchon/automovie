import { test_engine_geometry_merge_meshes as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_merge_meshes.test";

/**
 * `mergeMeshes` concatenates meshes, rebasing each member's indices by
 * the vertices before it, without passing the buffers as an argument list.
 *
 * Member: 48004 vertices and 216000 indices, index i addressing vertex i mod
 * 48003 (the last vertex is unreferenced).
 *
 * Scenarios:
 *
 * 1. Two such members merge to 288024 position components and 432000 indices.
 * 2. The last index is the second member's own last index rebased by 48004:
 *    (215999 mod 48003) + 48004.
 * 3. The authored final coordinate (0) survives.
 * 4. A 2 x 2 x 0.2 wall merged with an unindexed UV triangle rebases the
 *    triangle to the wall's vertex count plus 2 and drops normals and UVs (not
 *    common); two triangles with normals keep 12 UV and 18 normal components;
 *    no member merges to nothing.
 * 5. A skinned member, an index past its member's own vertices and normals short
 *    of their vertices are refused by their own diagnostics.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names large-buffer rebasing, implicit indices, shared attributes and refusal conditions.
 * @evidence contracts/development/testing.md#behavioral-verification Merges large explicit buffers and small mixed geometry, reading actual lengths, final indices, retained data and diagnostics.
 * @evidence contracts/development/testing.md#independent-expectations Two members give twice their lengths. The last second-member index is its authored remainder plus 48004. A missing member attribute cannot be common.
 */
export function test_engine_geometry_merge_meshes(): void {
  verify();
}
