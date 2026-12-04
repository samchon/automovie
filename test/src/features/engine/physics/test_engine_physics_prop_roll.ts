import { test_engine_physics_prop_roll as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_prop_roll.test";

/**
 * Pins the contact impulse and the no-slip roll that follows it.
 *
 * Scenarios:
 * 1. A translating solid ball skids, rolls and stops at the calculated seconds.
 * 2. An axle-constrained wheel starts rolling immediately and keeps its lane.
 * 3. An incline splits gravity between rolling translation and rotation.
 * 4. A larger contact gap, departing speed, axle-aligned speed and inadequate
 *    rolling traction are refused.
 */
export function test_engine_physics_prop_roll(): void {
  verify();
}
