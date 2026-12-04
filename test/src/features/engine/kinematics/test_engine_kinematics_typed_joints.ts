import { test_engine_kinematics_typed_joints as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_typed_joints.test";

/**
 * The articulated rig's typed joints: revolute, continuous, prismatic, fixed
 * and spherical, with limits and URDF-mimic couplings resolved before space.
 *
 * Scenarios:
 *
 * 1. A revolute hinge about +Z turns its child's point by the travel (90° maps (1,
 *    0) to (0, 1)) and refuses a travel past its range; a continuous joint
 *    accepts any turn (450° equals 90°); a prismatic slider moves its child by
 *    the travel along its axis; a fixed joint never moves.
 * 2. A ratio coupling with offset sets the follower to `r·q + o` from its leader;
 *    a table coupling interpolates linearly and holds its ends.
 * 3. A reversible ratio and a reversible decreasing table derive the leader from a
 *    named follower. Between two followers, the later input wins. Naming a
 *    non-reversible follower, or conflicting follower and leader, is refused.
 * 4. A coupling cycle, a leader that is not a one-axis joint and a zero reversible
 *    ratio are refused when the rig is prepared.
 * 5. A cone limit admits a 30° swing within a 45° cone and refuses 60°, and
 *    refuses a twist outside its interval; a locked spherical axis refuses any
 *    turn about it; a travel given to a spherical link, or angles given to a
 *    one-axis link, are refused.
 * 6. Interlock: a door's hinge held by a bolt that a key's turn retracts
 *    (a table coupling) refuses an opening while locked, allows the door at
 *    rest and once the key has turned; an interlock held by a fixed link is
 *    refused when the rig is prepared.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the joint types, forward and inverse couplings, range checks and bolt interlock.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares in-memory rigid trees and reads their bound demands with positional angles or travels. Invalid definitions reach the preparation entry point.
 * @evidence contracts/development/testing.md#independent-expectations Uses unit offsets, trigonometric positions and explicit coupling arithmetic to derive world positions, with adjacent range, lock and input refusals.
 */
export function test_engine_kinematics_typed_joints(): void {
  verify();
}
