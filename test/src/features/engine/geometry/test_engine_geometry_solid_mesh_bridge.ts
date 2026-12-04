import { test_engine_geometry_solid_mesh_bridge as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_solid_mesh_bridge.test";

/**
 * `AutoMovieEngineSolidMeshPlan.triangulate` bridges a periodic band's two
 * winding cycles where they stand closest, whatever their vertex numbering.
 *
 * Fixture: the band 0 < u < 1 of a chart with phase period 2 pi, bounded by two
 * winding cycles of eight vertices at the phases 2 pi k / 8: cycle A at u = 0
 * (ids 0 to 7, starting at column `offset`) and cycle B at u = 1 (ids 8 to 15,
 * starting at phase 0).
 *
 * Scenarios, for offsets 4, 3 and 0 and metric phase scales 1 and 40:
 *
 * 1. A plan exists with 16 triangles (an annulus of 8 + 8 boundary vertices).
 * 2. Each triangle has positive chart area and a phase span under half a period.
 * 3. The areas sum to the band's 1 x 2 pi.
 * 4. When every pair across the two cycles is already occupied, the planner
 *    reports that visibility left the component without an admitted bridge.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names periodic bridging with rotated starts, metric scale, positive orientation and chart area.
 * @evidence contracts/development/testing.md#behavioral-verification Triangulates the actual winding bands under several offsets and walks the emitted chart triangles.
 * @evidence contracts/development/testing.md#independent-expectations Two boundary cycles of eight vertices give an annulus of 16 triangles. Its area is width one times phase period 2π, regardless of vertex numbering.
 */
export function test_engine_geometry_solid_mesh_bridge(): void {
  verify();
}
