import { test_engine_kinematics_resolve_pose_arm_raise_rest_frame as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_resolve_pose_arm_raise_rest_frame.test";

/**
 * The engine's named clinical-angle convention on a code-authored T-pose rig.
 * Its lengths and identity rest rotations are conventional test inputs, not
 * primary anatomical measurements or observations of a rendered Human figure.
 *
 * The stickman arm rests in a T-pose: the upper arm carries an **identity**
 * rest rotation and points down its parent's +x (a horizontal arm), the forearm
 * and hand continue along +x. Under that geometry the humanoid abduction axis
 * swings the +x arm through the vertical plane, so rig `+90` lifts the **left**
 * hand overhead while rig `−90` drops it, and the mirror holds on the right.
 * The whole point of {@link AutoMovieEngineHumanoidRestFrame} (left `sign +1
 * neutral 90`, right `sign −1 neutral 90`) is to erase that per-side sign: in
 * **clinical** space a single `abduction 180` raises _either_ arm overhead, `0`
 * lets it hang.
 *
 * Scenarios:
 *
 * 1. At rest each hand sits at shoulder height (the arm is horizontal).
 * 2. Read as clinical through the rest frames, `abduction 180` lifts **both**
 *    hands above the shoulders with the _same_ value (no left/right mirror),
 *    and `abduction 0` drops both below: the semantic the flip promises.
 * 3. A clinical pose resolved with the frames equals the pre-converted rig pose
 *    resolved without them (left clinical 180 ≡ rig 90; right clinical 180 ≡
 *    rig −90), tying the semantics back to the raw rig articulation.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers symmetric clinical arm raise and drop, tying those movements to the opposite-sign raw rig angles.
 * @evidence contracts/development/testing.md#behavioral-verification Reads hand heights from prepared readers of the identity-rest T-pose with and without the humanoid rest-frame table.
 * @evidence contracts/development/testing.md#independent-expectations Clinical 180 maps to raw +90 on the left and -90 on the right in the given frames. A quarter turn of either horizontal limb raises its hand at those signs, while clinical zero drops it.
 */
export function test_engine_kinematics_resolve_pose_arm_raise_rest_frame(): void {
  verify();
}
