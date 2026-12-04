import { test_engine_kinematics_hinged_arm_natural_pole as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_hinged_arm_natural_pole.test";

/**
 * `AutoMovieEngineHingedArmSwivel.natural` is Kim, Li, Milutinović and Rosen's
 * natural pole (2012, Eq. 13-15): the part of the head-to-wrist vector across
 * the shoulder-to-wrist line, `f' = f - (f . n) n`.
 *
 * Scenarios:
 *
 * 1. Shoulder at the origin, wrist 0.5 m ahead on +Z, head centre 0.3 m up on
 *    +Y: f = (0, -0.3, 0.5) and n = +Z, so the pole is (0, -0.3, 0), the elbow
 *    down.
 * 2. Wrist at (0.3, 0, 0.4) and its mirror (-0.3, 0, 0.4): f . n = 0.5 for
 *    both, so each pole is (0, -0.3, 0), the mirror image of the other.
 * 3. The head on the shoulder-to-wrist line, (0, 0, 0.25), leaves no pole, and
 *    neither does a wrist at the shoulder.
 */
export function test_engine_kinematics_hinged_arm_natural_pole(): void {
  verify();
}
