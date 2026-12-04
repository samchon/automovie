import { test_engine_physics_linearize_interval as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_linearize_interval.test";

/**
 * `linearizePhysicalInterval` freezes only strictly violated inequality rows
 * for a probe value.
 *
 * Scenarios:
 *
 * 1. A value above the maximum 3 (value 5, minimum 0) gives rows [0, probe - 3].
 * 2. A value below the minimum 0 (value -1, maximum 3) gives rows [probe - 0, 0].
 * 3. A value inside gives only zero rows.
 * 4. Equal bounds (2, 2) at value 2 give one signed row [probe - 2, 0].
 * 5. An absent bound gives no row.
 * 6. Equality probes across a crossing: for value -1e-6 and 1e-6 with bounds (0,
 *    0), the two rows sum to a full unit derivative over a step of 1e-4. Slack
 *    and exact boundaries (values 0, 0.5, 1 in [0, 1]) give zero rows either
 *    side. A violated lower side (-1e-6, minimum 0) gives [1e-4] for a probe of
 *    1e-4; a violated upper side (1e-6, maximum 0) gives [-1e-4] for a probe of
 *    -1e-4; a narrow interval (-1e-4, [0, 1e-6]) gives [1e-4, 0].
 *
 * @evidence contracts/development/common.md#meaningful-documentation Distinguishes active lower and upper residuals, equality, omitted bounds and probes crossing strict slack boundaries.
 * @evidence contracts/development/testing.md#behavioral-verification Freezes rows at scalar lower, upper, equal and inactive conditions and evaluates them on independent probes.
 * @evidence contracts/development/testing.md#independent-expectations Subtracting the relevant bound gives the expected residual. A 1e-4 equality probe yields unit derivative, while slack and exact inequality edges stay zero.
 */
export function test_engine_physics_linearize_interval(): void {
  verify();
}
