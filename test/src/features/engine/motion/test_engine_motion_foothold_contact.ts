import { test_engine_motion_foothold_contact as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_foothold_contact.test";

/**
 * A foothold aligns its sole, admits each vertex and reports available grip.
 *
 * Scenarios:
 *
 * 1. A flat contact and a 10 degree ramp admit the same requested plan point.
 * 2. Low traction slips, an explicit override holds, and a curb under one
 *    vertex refuses by gap. An occupied point or steep slope refuses.
 * 3. Missing geometry, invalid input and an unsupported relocation refuse.
 */
export function test_engine_motion_foothold_contact(): void {
  verify();
}
