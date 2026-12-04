import { test_engine_motion_dead_blend as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_dead_blend.test";

/**
 * Dead blending integrates the outgoing velocity through a cut.
 *
 * Scenarios:
 *
 * 1. A translating and turning frame keeps its cut rates and fades halfway
 *    after one velocity halflife.
 * 2. A sparse pose keeps its root velocity and reaches the live pose on time.
 * 3. Reading backward reproduces the same interior sample.
 */
export function test_engine_motion_dead_blend(): void {
  verify();
}
