import { test_engine_physics_placed_convex_core as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_placed_convex_core.test";

/**
 * Verify the placed polyhedral cores and the rounded radius read by GJK.
 *
 * Scenarios:
 *
 * 1. A translated and turned box shares its eight world corners with the same hull
 *    written as points in the shape's frame.
 * 2. The same placed sphere core reaches zero at touching and becomes negative
 *    when the two spheres strictly overlap.
 */
export function test_engine_physics_placed_convex_core(): void {
  verify();
}
