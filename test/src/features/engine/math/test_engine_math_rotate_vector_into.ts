import { test_engine_math_rotate_vector_into as verify } from "../../../../../packages/engine/src/math/test_engine_math_rotate_vector_into.test";

/**
 * `rotateVectorInto` writes the rotated vector into the caller's record.
 *
 * Scenarios:
 *
 * 1. A caller-normalized +Z quarter turn maps (1, 2, 3) to (-2, 1, 3).
 * 2. A +Z half turn recovers a finite X and preserves a subnormal Z.
 * 3. Separate and aliased destinations retain identity and exact parity.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers caller normalization, frame direction, overflow recovery and write ownership.
 * @evidence contracts/development/testing.md#behavioral-verification Both public rotations run on two typed vector fixtures. Each caller-owned write is checked through the returned record, with separate and aliased destinations.
 * @evidence contracts/development/testing.md#independent-expectations A +Z quarter turn sends +X to +Y and +Y to -X. The 1e-12 absolute bound allows rounding of the normalized half-angle components and the scalar operations on inputs of magnitude at most three. An exact +Z half turn negates X and Y and preserves Z even when twice X overflows. Object.is checks the separate contract of componentwise parity with the allocating entry.
 */
export function test_engine_math_rotate_vector_into(): void {
  verify();
}
