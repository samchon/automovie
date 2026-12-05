import { test_engine_geometry_physical_vertices_merge as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_physical_vertices_merge.test";

/**
 * `mergeMeshes` keeps each member's physical source lineage, and legacy
 * (source-less) vertices stay a position-derived cohort.
 *
 * Fixture: triangle A (0,0,0), (1,0,0), (0,1,0) with sources 11, 12, 13 and
 * triangle B (1,0,0), (0,0,0), (0,-1,0) with 12, 11, 14, both in the domain
 * `actual-instance`: they share the edge 11-12 wound oppositely.
 *
 * Scenarios:
 *
 * 1. A + B resolves to 0, 1, 2, 1, 0, 3 and validates as a manifold; (A + B) + A
 *    resolves to 0, 1, 2, 1, 0, 3, 0, 1, 2 with the same lineage as A + (B +
 *    A).
 * 2. B's sources in another domain share nothing with A: 0..5.
 * 3. A beside a legacy copy and its unindexed twin publishes null for the legacy
 *    vertices and resolves them as one cohort, 0, 1, 2, 3, 4, 5, 3, 4, 5;
 *    moving a legacy position recomputes it (6 at the moved vertex).
 * 4. A merged with itself moved 2 m is refused ("physicalVertices", "aliases
 *    disagree"); a member with a negative reference is refused.
 * 5. Editing the merged lineage changes no member's; legacy-only and empty merges
 *    carry no lineage.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names shared and disjoint domains, grouping, legacy behaviour, ownership and malformed lineage.
 * @evidence contracts/development/testing.md#behavioral-verification Merges related, independent and legacy meshes and reads actual physical vertices and topology, then changes placement and returned lineage.
 * @evidence contracts/development/testing.md#independent-expectations Equal source IDs in one domain share the literal edge with opposite traversal. Other domains retain distinct entries. A declared alias moved 2 m no longer shares its required grid cell.
 */
export function test_engine_geometry_physical_vertices_merge(): void {
  verify();
}
