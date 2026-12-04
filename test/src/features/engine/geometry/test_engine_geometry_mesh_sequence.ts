import { test_engine_geometry_mesh_sequence as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_mesh_sequence.test";

/**
 * `separateMeshSequence(meshes, axis, gap)` translates an ordered sequence
 * rigidly along the axis so each mesh stands at least `gap` in front of every
 * earlier one where their projections overlap, in one pass.
 *
 * Fixture: triangles (x - 1, -1), (x + 1, -1), (x, 1) at depth z, with +z
 * normals, permuted onto each axis.
 *
 * Scenarios:
 *
 * 1. Depths 0, -1, 1 with gap 0.2 finish at -0.6, -0.4, 1.6 along x, y and z;
 *    normals and transverse coordinates are kept, the input unchanged, every
 *    output buffer new.
 * 2. Depths 0, then -20 moved 10 aside, then -1: the first and last still stand
 *    0.2 apart.
 * 3. Already separated, single and empty sequences are returned as they are; a
 *    finite member at 1e200 already clear needs no area arithmetic.
 * 4. Gap -1 ("clearance"), a malformed member ("triangle buffers"), travel
 *    overflow ("translation") and position overflow ("positions") refuse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names axial rigid offsets, pairwise clearance across a gap, ownership and failure conditions.
 * @evidence contracts/development/testing.md#behavioral-verification Separates authored ordered triangles on all axes and checks actual depth, transverse data, identity, malformed members and unrepresentable travel.
 * @evidence contracts/development/testing.md#independent-expectations Pairwise depth bounds imply consecutive overlap gaps of at least 0.2. Fixed transverse offsets identify disjoint pairs and leave the nonadjacent overlap constrained.
 */
export function test_engine_geometry_mesh_sequence(): void {
  verify();
}
