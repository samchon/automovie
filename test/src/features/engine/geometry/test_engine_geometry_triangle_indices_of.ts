import { test_engine_geometry_triangle_indices_of as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_triangle_indices_of.test";

/**
 * `triangleIndicesOf(mesh, label)` returns a mesh's triangle index run (its own
 * array, or 0, 1, 2, ... when it has none), refusing a run it cannot read.
 *
 * Scenarios:
 *
 * 1. Nine positions without indices read as [0, 1, 2].
 * 2. Given indices are returned as the same array.
 * 3. Four coordinates ("whole xyz triples"), two indices ("in threes"), index 3 of
 *    three vertices and index -1 ("does not carry") are refused under the
 *    label.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names implicit and borrowed index runs, cardinality and range refusals with a label.
 * @evidence contracts/development/testing.md#behavioral-verification Reads mesh indices for indexed and implicit triangle inputs, then calls the same owner on incomplete and invalid buffers.
 * @evidence contracts/development/testing.md#independent-expectations Three XYZ triples define one implicit triangle [0,1,2]. The supplied explicit buffer retains identity. Index 3 is outside a three-vertex mesh.
 */
export function test_engine_geometry_triangle_indices_of(): void {
  verify();
}
