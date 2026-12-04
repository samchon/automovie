import { test_engine_geometry_vertex_colour as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_vertex_colour.test";

/**
 * Vertex colour follows vertex correspondence, not world coordinates, through
 * `transformMesh`, `mergeMeshes` and a deformer
 * (`createMeshDeformer`).
 *
 * Fixture: the three-vertex coloured triangle (`vertexColourMesh`) and the same
 * mesh without colours.
 *
 * Scenarios:
 *
 * 1. A mirroring placement (scale (-2, 3, 1)) keeps the RGB in order in a copied
 *    buffer and reverses the winding to indices (0, 2, 1); a bare mesh stays
 *    bare.
 * 2. Merging bare, coloured and bare unindexed meshes fills white (1) around the
 *    colours; two coloured meshes keep both in order; an empty and a wholly
 *    bare merge carry no colours.
 * 3. A deformation lifting z by 0.1 inside radius 2 moves the first vertex up and
 *    keeps its RGB.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names source color correspondence through mirrored placement, mixed merging and deformation.
 * @evidence contracts/development/testing.md#behavioral-verification Applies the three geometry owners to a literal textured or bare triangle and examines color array ownership and alignment with positions.
 * @evidence contracts/development/testing.md#independent-expectations A geometric mirror changes winding while leaving vertex slots fixed. Bare members beside colored ones get white, and displacement changes only geometry.
 */
export function test_engine_geometry_vertex_colour(): void {
  verify();
}
