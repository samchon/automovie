import { test_engine_physics_gjk_signed_bounds as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_gjk_signed_bounds.test";

/**
 * Distinguish signed clearance, exact touch, and feasible overlap proofs.
 *
 * Scenarios:
 *
 * 1. Sphere pairs exercise all three signs and a negative floor at equality.
 * 2. Tiny positive core gaps survive the near-zero stop and extreme seed scales.
 * 3. Coincident boxes, touching faces and thin separated cores keep valid bounds.
 * 4. Fixed offsets survive common translation and represented quaternion scaling.
 * 5. Invalid geometry, poses and floors yield an unresolved interval.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios distinguish signs, equality, placement models and admission failures.
 * @evidence contracts/development/testing.md#behavioral-verification The live and fixed pair readers exercise ordered solids through the exported Physics namespace.
 * @evidence contracts/development/testing.md#independent-expectations Sphere centre distances minus radii and axial polyhedral extents give independent signed values.
 */
export function test_engine_physics_gjk_signed_bounds(): void {
  verify();
}
