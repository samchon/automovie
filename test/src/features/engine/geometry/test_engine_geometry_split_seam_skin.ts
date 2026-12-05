import { test_engine_geometry_split_seam_skin as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_split_seam_skin.test";

/**
 * The curved-seam split's skin is watertight.
 *
 * Fixture: `ConstructionSplitSeam` with its profile, realized with its skin at
 * chord 1e-4 m.
 *
 * Scenarios:
 *
 * 1. Every edge of the skin is used by exactly two triangles except the edges on
 *    the free ends (z = 0.06 and z = -0.11 m), and none by more.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the closed curved-seam interior and two specified free-end planes.
 * @evidence contracts/development/testing.md#behavioral-verification Realizes the profiled split at the stated chord and counts incidences on its emitted triangle edges.
 * @evidence contracts/development/testing.md#independent-expectations Each interior edge of the watertight surface must have exactly two uses. The specified free-end planes explain the permitted boundary edges.
 */
export function test_engine_geometry_split_seam_skin(): void {
  verify();
}
