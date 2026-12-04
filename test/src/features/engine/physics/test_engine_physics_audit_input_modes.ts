import { test_engine_physics_audit_input_modes as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_audit_input_modes.test";

/**
 * Verify which geometry and displayed witnesses a motion audit reads.
 *
 * Scenarios:
 *
 * 1. Physical profile and geometry-only selections reuse their own description.
 * 2. A fixed local point, a ray extension and a blend use different positions, and
 *    an untagged blend reads as the tagged one.
 */
export function test_engine_physics_audit_input_modes(): void {
  verify();
}
