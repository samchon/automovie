import { test_engine_geometry_mesh_sweep as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_mesh_sweep.test";

/**
 * `meshSweep` sweeps one constant polygon section along a path, one smooth ring
 * per path point, capped.
 *
 * Fixture: the 2 m procedural test square, and the same square scaled by 0.1.
 *
 * Scenarios:
 *
 * 1. The small square along the horizontal bend (0,0,0), (2,0,0), (2,2,0) meshes;
 *    the 2 m square up the 2 m vertical path encloses 2 x 2 x 2 = 8 m^3 within
 *    1e-12.
 * 2. The bent sweep rebuilds to the same numbers.
 * 3. A one-point path ("needs at least two points") and two coincident points
 *    ("points 0 and 1 coincide") are refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names a bent and a vertical sweep, deterministic mesh and invalid paths.
 * @evidence contracts/development/testing.md#behavioral-verification Sweeps procedural square sections along actual paths, inspecting volume and comparing the repeated result and short or coincident refusals.
 * @evidence contracts/development/testing.md#independent-expectations A 2 by 2 square on a straight 2 m path encloses a prism of volume 8. A one-point or zero-length path has no valid sweep segment.
 */
export function test_engine_geometry_mesh_sweep(): void {
  verify();
}
