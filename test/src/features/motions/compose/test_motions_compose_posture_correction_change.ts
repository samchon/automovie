import { test_motions_compose_posture_correction_change as verify } from "../../../../../packages/motions/src/internal/walking-terrain/posture-correction/test_motions_compose_posture_correction_change.test";

/**
 * `prepareHumanPostureCorrection` traces the change a correction makes, not
 * the corrected posture: a read adds the change at its second to the posture it
 * is given, so a posture other than the one corrected keeps its own values and
 * takes the change on top, a joint the uncorrected posture leaves out changing
 * from zero. Its forced knots are the ramps' ends, the phase's bounds and the
 * events strictly inside the window, sorted and distinct.
 *
 * Scenarios:
 *
 * 1. With the phase and events at 2.4, 3.2 and 1 s, the forced knots are 1.5, 1.8,
 *    2.4 and 2.5: 2.4 once, 3.2 past the window and 1 at its edge dropped.
 * 2. A correction lifting the root 5 cm, turning the heading 2 degrees and bending
 *    the unset spine to 5 degrees, read on a posture at x = 7 m, heading 30 and
 *    spine (10, 1, 0): x stays 7, the root rises 5 cm to 0.95 m, the heading
 *    reads 32 and the spine (15, 1, 0), at every tenth of a second in the
 *    window.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names distinct forced marks and the root, yaw and spine deltas applied to a different input posture.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares a correction on one posture and samples it against a different posture every tenth of a second. Also calls the marks helper with internal and excluded events.
 * @evidence contracts/development/testing.md#independent-expectations The written corrections add 0.05 m to 0.9, 2 degrees to heading 30 and 5 degrees to spine flexion 10, preserving the x coordinate and other two spine axes. Literal times determine the sorted unique marks.
 */
export function test_motions_compose_posture_correction_change(): void {
  verify();
}
