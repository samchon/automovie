import { test_engine_geometry_bicubic_bound_admission as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_bicubic_bound_admission.test";

/**
 * Bicubic planners admit positive work limits and diagnose unrepresentable
 * second-derivative bounds before subdivision.
 *
 * Scenarios:
 *
 * 1. The same affine patch in atlas and Hermite form qualifies with one cell.
 * 2. A large finite translation overflows the existing derivative stencil. Neither
 *    planner treats the arithmetic refusal as exhausted work.
 * 3. A zero tolerance, zero cell cap, two-vertex chunk cap and negative initial
 *    index refuse at admission.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the affine witness, the distinct derivative arithmetic failure and the invalid work policies.
 * @evidence contracts/development/testing.md#behavioral-verification Drains the public atlas generator to observe its summary and invokes the real Hermite plan from admitted paths. Queries malformed work policies through both entry points.
 * @evidence contracts/development/testing.md#independent-expectations An affine grid needs no split because its second derivatives vanish. Doubling the finite translation two to the power 1023 overflows in the derivative stencil. Its refusal differs from an exhausted budget. Each limit lies just outside its documented domain.
 */
export function test_engine_geometry_bicubic_bound_admission(): void {
  verify();
}
