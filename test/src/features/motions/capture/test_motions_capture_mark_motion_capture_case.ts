import { test_motions_capture_mark_motion_capture_case as verify } from "../../../../../packages/motions/src/internal/capture/test_motions_capture_mark_motion_capture_case.test";

/**
 * Check how capture overlays produce inspection marks and labels.
 *
 * Scenarios:
 *
 * 1. Make the two-point trail a polyline, the one-point trail a point and the
 *    empty trail no mark. Preserve the separate target and report both drift
 *    samples.
 * 2. Group red marks under the shared trail-and-target label, keep the blue
 *    trail label and flag the violet drift beyond 5 mm.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The cases identify each mark kind, palette and flagged distance threshold.
 * @evidence contracts/development/testing.md#behavioral-verification The overlay composer is checked against the complete expected mark and legend object.
 * @evidence contracts/development/testing.md#independent-expectations Point counts, given colours and direct comparison of sample drift with 5 mm determine the expected records.
 */
export function test_motions_capture_mark_motion_capture_case(): void {
  verify();
}
