import { test_engine_kinematics_hinged_arm_facing_singularity as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_hinged_arm_facing_singularity.test";

/**
 * A rotated hinge returns its own reach result when the certified sweep skips
 * every swivel.
 *
 * Scenarios:
 *
 * 1. Two one-metre links with a 90 degree hinge reach one metre down and one
 *    metre forward in the root frame. A quarter-turn of the root rotates that
 *    same point to world space. Although every swivel overshoots, the fallback
 *    returns the least violating candidate and its placed effector.
 * 2. A target at the root leaves no aim direction and returns null.
 */
export function test_engine_kinematics_hinged_arm_facing_singularity(): void {
  verify();
}
