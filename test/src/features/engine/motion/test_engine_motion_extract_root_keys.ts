import { test_engine_motion_extract_root_keys as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_extract_root_keys.test";

/**
 * Pins translation and yaw extraction at baked keys.
 *
 * Scenarios:
 * 1. A quarter-turn carries the reference offset into the residual's Z axis.
 * 2. Missing nodes and scale-only nodes give distinct refusals.
 */
export function test_engine_motion_extract_root_keys(): void {
  verify();
}
