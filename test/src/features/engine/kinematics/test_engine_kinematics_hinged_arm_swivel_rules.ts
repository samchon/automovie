import { test_engine_kinematics_hinged_arm_swivel_rules as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_hinged_arm_swivel_rules.test";

/**
 * `AutoMovieEngineHingedArmSwivel.nearestAdmissible` takes the admissible
 * swivel nearest a desired one (Tolani, Goswami and Badler 2000), and `soften`
 * pulls a target near full extension in by ozz-animation's `SoftenTarget`.
 *
 * Scenarios:
 *
 * 1. A desired 30 degrees inside the arc 0 to 90 is kept; 120 takes the arc's
 *    near end 90; -170 takes the end 180 of the arc 100 to 180 the short way
 *    round (10 degrees away); no arc refuses with null.
 * 2. Bones of 1 m each and a target 1.9 m from the root with a ratio of 0.9:
 *    da = 1.8, ds = 0.2, alpha = 0.5, so the target moves to 1.8 + 0.2 (1 -
 *    81 / 3.5^4), 1.8920450 m, on the same line; a target at 1.5 m is not
 *    moved.
 */
export function test_engine_kinematics_hinged_arm_swivel_rules(): void {
  verify();
}
