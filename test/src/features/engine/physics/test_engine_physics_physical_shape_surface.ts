import { test_engine_physics_physical_shape_surface as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_physical_shape_surface.test";

/**
 * Selected surface witnesses follow the composed bone and collider frames.
 *
 * Scenarios:
 *
 * 1. A collider-local X normal selects the sphere's radial point, the capsule's
 *    axial midpoint with radial offset and the box's X face centre.
 * 2. The (1, 2, 2) direction selects a radial point, the upper cap and the
 *    positive box corner. From 0.01 m outward, the nearest point is the
 *    original witness.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the tied support features and the composed frames.
 * @evidence contracts/development/testing.md#behavioral-verification Reads prepared anchors and nearest points for each collider.
 * @evidence contracts/development/testing.md#independent-expectations The directions give the radial offsets, capsule cap and box corner in collider coordinates. The outward probe is 0.01 m from its witness.
 */
export function test_engine_physics_physical_shape_surface(): void {
  verify();
}
