import { test_engine_geometry_merge_mesh_parts as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_merge_mesh_parts.test";

/**
 * `mergeMeshParts(parts)` places each member by its transform, merges them, and
 * reports each member's range of the merged index buffer (an unindexed member
 * counting one index per vertex).
 *
 * Fixture: the unit right triangle with +z normals, indexed as "tread" and
 * unindexed as "riser" lifted 2 m in z.
 *
 * Scenarios:
 *
 * 1. Groups tread {0, 3} and riser {3, 3}; six merged vertices, the riser's at z =
 *    2; the parts are unchanged.
 * 2. A repeated id ("mesh part id "tread" must be unique") and a member with two
 *    indices ("mesh part "riser" needs triangle indices in threes") are
 *    refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names rigid placement, index ranges for indexed and implicit members, source preservation and malformed members.
 * @evidence contracts/development/testing.md#behavioral-verification Merges a positioned indexed triangle and implicit triangle and compares resulting positions, group ranges and input values.
 * @evidence contracts/development/testing.md#independent-expectations Each triangle contributes exactly three indices. The second starts at 3 and its z coordinate is 2 because of its written transform.
 */
export function test_engine_geometry_merge_mesh_parts(): void {
  verify();
}
