import { test_engine_kinematics_swing_twist_region_shared as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_swing_twist_region_shared.test";

/**
 * The default humanoid preparations share a region. A custom constraint
 * prepares the radius table in its own input frame.
 *
 * Scenarios:
 *
 * 1. The default shoulder prepared from the canonical records and from its
 *    humanoid bone name shares one region.
 * 2. A custom shoulder capped at 60 degrees uses its prepared swing basis.
 *    Its region carries the custom constraint and no ray exceeds the cap.
 */
export function test_engine_kinematics_swing_twist_region_shared(): void {
  verify();
}
