import { test_engine_physics_gjk_local_support as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_gjk_local_support.test";

/**
 * Preserve the cold support rules and the selected second-solid witness.
 *
 * Scenarios:
 *
 * 1. The mapped box and capsule select their positive coordinates on ties.
 * 2. Two separated boxes retain distance after a common rotation.
 * 3. Axial spheres have unique witnesses in both orders and after placement.
 * 4. A nested witness query and reused callback storage preserve the outer read.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify the tie convention, the unique oracle, and callback ownership.
 * @evidence contracts/development/testing.md#behavioral-verification The fixture uses prepared support readers and the public cold witness in each order.
 * @evidence contracts/development/testing.md#independent-expectations Box extents, capsule radius and sphere axes independently give the expected distances and points.
 */
export function test_engine_physics_gjk_local_support(): void {
  verify();
}
