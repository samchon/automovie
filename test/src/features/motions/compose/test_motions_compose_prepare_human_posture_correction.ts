import { test_motions_compose_prepare_human_posture_correction as verify } from "../../../../../packages/motions/src/internal/walking-terrain/posture-correction/test_motions_compose_prepare_human_posture_correction.test";

/**
 * `prepareHumanPostureCorrection` solves a balance correction only at the knots
 * AutoKnots places to the caller's requirement and trajectories what it changes:
 * `marks`, the window's ramps' ends, its phase's bounds and each event inside
 * it, are forced knots; a read adds the trajectory's change to the posture it is
 * given inside the window and leaves it outside.
 *
 * Scenarios, a window from 1 to 3 s with 0.5 s ramps and an event at 2.2 s, on
 * an upstream posture standing still:
 *
 * 1. The forced knots are 1.5, 2.2 and 2.5; the event at 0.5 s, outside the
 *    window, is not one, nor are the window's own ends.
 * 2. A correction moving the root 0.1 m along +X and bending the spine 5 degrees
 *    throughout is read exactly at every second inside the window.
 * 3. Before 1 s and after 3 s the posture is left as given.
 * 4. A joint the correction leaves as it was is not written.
 * 5. A correction moving the root `0.1 sin²(π (t − 1) / 2)` metres, at rest at the
 *    window's ends, is exact at the forced knots and within the requirement's
 *    half millimetre on a 1/120 s grid; it is solved at fewer seconds than that
 *    grid has.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names forced knots, constant and smooth corrections, range identity, retained joints and the bounded adaptive solve count.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares direct correction callbacks on a small posture, reads them on a fixed 120 Hz grid and records the callback's solve seconds.
 * @evidence contracts/development/testing.md#independent-expectations The constant input fixes a 0.1 m translation and 5-degree spine value. The smooth input's sine-squared formula fixes its values at the forced marks and throughout the grid, within the prescribed half-millimetre bound.
 */
export function test_motions_compose_prepare_human_posture_correction(): void {
  verify();
}
