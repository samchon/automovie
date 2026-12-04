import { test_engine_geometry_physical_vertices_deform as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_physical_vertices_deform.test";

/**
 * Placement (`transformMesh`) and deformation (`createMeshDeformer`) keep each
 * vertex's physical source and refuse to separate declared aliases.
 *
 * Fixture: the unit right triangle plus a fourth vertex at the origin aliasing
 * vertex 0 (sources 0, 1, 2, 0); a field lifting z by 0.1 within radius 2.
 *
 * Scenarios:
 *
 * 1. A mirroring placement (-1, 2, 1) copies the lineage and reverses the winding
 *    to (0, 2, 1); editing its lineage changes the source's none.
 * 2. Two aliases 0.49 nm apart share a vertex; scaling x by 10 would split them
 *    and is refused ("physicalVertices", "aliases disagree").
 * 3. The common field keeps the aliases (0, 1, 2, 0) and the partition
 *    (`createMeshPhysicalPartitionMatcher`); its lineage is a copy; a
 *    per-vertex influence zero at the alias would split it and is refused.
 * 4. Beside a legacy copy, an influence zero at the legacy vertex 7 keeps null
 *    legacy entries, recomputes them to 0, 1, 2, 0, 3, 4, 5, 6 and no longer
 *    matches the partition.
 * 5. A reference -1 is refused by both; a zero-area triangle is refused despite
 *    its sources ("nonzero source and output area without overflow").
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names alias preservation through placement and deformation, mirrors, legacy recomputation and malformed influence.
 * @evidence contracts/development/testing.md#behavioral-verification Places and deforms explicit-lineage and mixed legacy triangles, then observes winding, source partition and alias disagreement refusals.
 * @evidence contracts/development/testing.md#independent-expectations An x mirror reverses triangle winding. Tenfold stretch carries 0.49 nm beyond its original grid cell. Equal field samples preserve aliases and deliberately different samples separate them.
 */
export function test_engine_geometry_physical_vertices_deform(): void {
  verify();
}
