import { test_motions_posture_arm_trajectory_deepest_step as verify } from "../../../../../packages/motions/src/internal/arm-trajectory/solver/test_motions_posture_arm_trajectory_deepest_step.test";

/**
 * A frame step's deepest probe is read exactly wherever it passes its
 * allowance: the bounding sphere, the hull's box and its face planes skip only
 * chords they prove clear.
 *
 * Fixture: a 2 m by 1/8 m by 1/8 m hull, whose bounding sphere reaches a metre
 * past its faces, placed by two half-turns and translations; a radius-0 probe
 * whose chord is given in the hull's own frame. The allowance is 1/32 m.
 *
 * Scenarios:
 *
 * 1. A chord 1/64 m above the hull's long face, inside its bounding sphere, passes
 *    its allowance at a clearance of 1/64 m.
 * 2. A chord past the hull's end, 1/64 m beyond its end face and its long face
 *    alike, is nearest its edge and passes at a clearance of √2/64 m, more than
 *    either face's height.
 * 3. A chord 1/16 m above the long face keeps its allowance and reads no sweep.
 */
export function test_motions_posture_arm_trajectory_deepest_step(): Promise<void> {
  return verify();
}
