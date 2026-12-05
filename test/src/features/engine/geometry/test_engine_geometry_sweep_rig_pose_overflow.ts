import { test_engine_geometry_sweep_rig_pose_overflow as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_sweep_rig_pose_overflow.test";

/**
 * A volume-preserving sweep rig (`rigSweep`) refuses a posed scale that
 * overflows instead of publishing it, and keeps its prior scales.
 *
 * Fixture: the branched body's left side sweep on its skeleton, scaled by 0.5
 * and sealed, posed with the upper arm turned 30 degrees and the forearm 90
 * degrees about z.
 *
 * Scenarios:
 *
 * 1. The bent joint expands its first scale above 1.
 * 2. A girth factor of MAX_VALUE fits the rest scale but overflows times that
 *    expansion: the pose refuses ("posed sweep scale is not positive or
 *    overflows") and the scale buffer stays as it was.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the bent-joint scale increase, posed overflow and retention of the previous buffer.
 * @evidence contracts/development/testing.md#behavioral-verification Runs the actual volume-preserving rig on the rest and bent skeleton under the extreme girth factor and compares scales after refusal.
 * @evidence contracts/development/testing.md#independent-expectations Multiplying MAX_VALUE by a previously measured expansion above one exceeds the finite range. The prior admitted state must remain readable after that failure.
 */
export function test_engine_geometry_sweep_rig_pose_overflow(): void {
  verify();
}
