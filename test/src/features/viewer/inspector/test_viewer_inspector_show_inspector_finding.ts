import { test_viewer_inspector_show_inspector_finding as verify } from "../../../../../packages/viewer/src/inspector/test_viewer_inspector_show_inspector_finding.test";

/**
 * Showing a finding during playback leaves the request, the playhead and the
 * labels at the witness, in the order the page runs them.
 *
 * Scenarios:
 *
 * 1. Playing at 3 s, the panel's handler runs, then the time readout's effect
 *    applies its stop rule to the snapshot it renders. Reducing both edits in
 *    that order leaves `at` at the 1.5 s witness with the arm and bed labelled,
 *    and the playhead stopped at 1.5 s.
 * 2. The earlier order, pausing in place and then locating, lets the readout's
 *    stop edit overwrite `at` with 3 s while keeping the labels: the defect
 *    this order removes.
 * 3. The stop rule implies no edit for a playing snapshot or for a snapshot that
 *    was already stopped.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names selection, seek, pause and restoration behavior when revealing a finding.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the finding reveal operation using controlled request and playhead snapshots, then reads the changed and restored state.
 * @evidence contracts/development/testing.md#independent-expectations The supplied witness second and affected paths determine the paused target and labels. The order and original playhead state determine whether a previous paused second can be restored.
 */
export function test_viewer_inspector_show_inspector_finding(): void {
  verify();
}
