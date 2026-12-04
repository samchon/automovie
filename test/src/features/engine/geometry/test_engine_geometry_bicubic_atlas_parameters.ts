import { test_engine_geometry_bicubic_atlas_parameters as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_bicubic_atlas_parameters.test";

/**
 * `realizeBicubicAtlas64(atlas, { retainTriangleParameters })` keeps
 * each triangle corner's own chart parameters, through shared vertices and
 * local omissions.
 *
 * Fixture: the unit bicubic plane patch and a second affine square beside it
 * sharing its x = 1 control column.
 *
 * Scenarios:
 *
 * 1. Both charts complete, with one (u, v) pair per index corner, each in [0, 1]
 *    and equal to the corner's own position (x - patch offset, y); at least two
 *    render indices on the shared edge carry u = 1 from one chart and u = 0
 *    from the other.
 * 2. Without retention no parameters are published, and the indices, positions
 *    and normals are the same.
 * 3. A five-vertex budget stays partial with parameters for its kept triangles;
 *    no patches give an empty buffer; a collapsed patch omits its zero-area
 *    triangles and publishes no pairs.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names local versus shared index coordinates, optional retention, partial work and empty or collapsed patches.
 * @evidence contracts/development/testing.md#behavioral-verification Realizes adjacent affine patches with retention enabled and disabled, then compares buffers, per-corner coordinates, sharing and the incomplete cases.
 * @evidence contracts/development/testing.md#independent-expectations Each patch's affine map makes local u equal world x minus its offset. The shared edge therefore has u = 1 and u = 0 on opposite charts. An omitted triangle contributes zero corner pairs.
 */
export function test_engine_geometry_bicubic_atlas_parameters(): void {
  verify();
}
