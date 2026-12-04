import { test_engine_motion_key_curve_admission as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_key_curve_admission.test";

/**
 * Admits the exact monotone tangent domain and identifies its authored fields.
 *
 * Scenarios:
 *
 * 1. Clock failure takes precedence over channel input mismatches.
 * 2. A shared field spans both sides and a cut supplies two independent fields.
 * 3. Boundary tangents, the fixed-opposite singleton and impossible repairs stay distinct.
 * 4. Vector axes, flat lanes, unused sides and angular winding keep their semantics.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the clock, tangent and repair conditions under test.
 * @evidence contracts/development/testing.md#behavioral-verification Calls public standalone and aligned preparation with explicit seconds and rates.
 * @evidence contracts/development/testing.md#independent-expectations The rising and falling slopes intersect at zero. The pair on the monotonicity boundary has a singleton fixed-opposite repair.
 */
export function test_engine_motion_key_curve_admission(): void {
  verify();
}
