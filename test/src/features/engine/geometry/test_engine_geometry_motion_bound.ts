import { test_engine_geometry_motion_bound as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_motion_bound.test";

/**
 * Binds travel to closed coverage and preserves the first exhaustion second.
 *
 * Scenarios:
 * 1. A small span after a large prefix retains its travel and exact end.
 * 2. Equality before a flat span chooses the first attainment. A clipped
 *    window distinguishes shortfall, equality and unrepresentable advance.
 * 3. Missing coverage and discontinuous spans refuse before a query can skip.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Specifies coverage, exact equality and advance resolution.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public prepared window and grid boundary.
 * @evidence contracts/development/testing.md#independent-expectations The dyadic speed 1/4 gives 1/4 metre from 1 to 2 and the following zero-speed span adds nothing.
 */
export function test_engine_geometry_motion_bound(): void {
  verify();
}
