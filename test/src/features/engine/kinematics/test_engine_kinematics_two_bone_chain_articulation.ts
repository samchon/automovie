import { test_engine_kinematics_two_bone_chain_articulation as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_two_bone_chain_articulation.test";

/**
 * `AutoMovieEngineKinematicsChains.twoBoneChainArticulation(props)` returns the
 * bone-local deltas of a resolved two-segment chain that land its end on the
 * target, bending toward world-down by default; `.prepare` shares the source
 * and target geometry.
 *
 * Fixture: unit segments hanging from the origin, (0,0,0) to (0,-1,0) to
 * (0,-2,0), every rest rotation the identity. Forward kinematics with identity
 * rests: mid = du (0,-1,0), end = mid + du dl (0,-1,0), du and dl the deltas.
 *
 * Scenarios:
 *
 * 1. Target (0, -2, 0), fully extended: both deltas are the identity within 1e-12.
 * 2. Target (1, -1, 0), at distance sqrt 2 (a 45 degree lift): the end lands on it
 *    within 1e-12, with and without an explicit bend normal (0, 0, 1); by
 *    default the mid joint bends toward world-down, to (0, -1, 0).
 * 3. Target (0, -5, 0) beyond reach: the end stops at (0, -2, 0).
 * 4. A target at the root and a zero-length upper or fore segment give null.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers extended and bent targets, preferred bend, unreachable clamp, prepared equivalence and degenerate chains.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the direct and prepared two-bone articulation owners with explicit unit offsets, then reapplies their returned local rotations to those offsets.
 * @evidence contracts/development/testing.md#independent-expectations With identity rests the rotated offsets sum to the effector. The straight shell is two units, the right-angle target is one unit right and down, and a zero segment or coincident target has no usable orientation.
 */
export function test_engine_kinematics_two_bone_chain_articulation(): void {
  verify();
}
