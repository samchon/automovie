import { test_engine_physics_gjk_warm_start as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_gjk_warm_start.test";

/**
 * Retain the support direction that proves the published lower endpoint.
 *
 * Scenarios:
 *
 * 1. Two unit cubes admit the same floor with different first-probe intervals.
 * 2. A later feasible segment disproves a floor while the first axis still wins.
 * 3. Reversing a pair reverses its explicit axis. Interleaved reads own results.
 * 4. Zero and nonfinite seeds share the cold path, and a wrong-way seed stays safe.
 * 5. Carry the measured axis through changed placements of the same pair.
 *    Compare the resulting intervals to cold reads and exact cube gaps.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios pin the first support, proof retention, and independent read ownership.
 * @evidence contracts/development/testing.md#behavioral-verification Both prepared readers take ordered cube cores and explicit directions from the public Physics SDK.
 * @evidence contracts/development/testing.md#independent-expectations Cube coordinate ranges give the exact gap, first projection, and the feasible segment upper bound.
 */
export function test_engine_physics_gjk_warm_start(): void {
  verify();
}
