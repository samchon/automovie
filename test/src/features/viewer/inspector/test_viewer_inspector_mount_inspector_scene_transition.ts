import { test_viewer_inspector_mount_inspector_scene_transition as verify } from "../../../../../packages/viewer/test/integration/test_viewer_inspector_mount_inspector_scene_transition";

/**
 * The Viewer places last the shot a painted picture shows most of, so its
 * diagnostics and requested marks follow that shot, as the draw page's records do.
 *
 * Scenarios, on shot A from 0 to 2 s on its clock 1 + t and shot B from 1 s
 * through a one-second cross dissolve, with a subject that observes its placed
 * samples:
 *
 * 1. Painting 1.25 s, the dissolve's first half, places the outgoing A by
 *    `seekShot` at its own clock and then observes the sample, which offers no
 *    synchronous `place`, and reads the requested marks, with no `seek` after it.
 * 2. Painting 1.75 s, its second half, places the live B by `seek`, and the sample
 *    offers `place`. A cue-only request skips the mark read.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States both halves of the dissolve and what synchronous placement each sample can expose after selecting a played source cue.
 * @evidence contracts/development/testing.md#behavioral-verification Mounts the inspector around the supplied two-shot subject, drives its playhead and checks the recorded place, seek and observation calls.
 * @evidence contracts/development/testing.md#independent-expectations The one-second dissolve begins at output one. At 1.25 the outgoing shot dominates and supplies requested marks from its own placement. At 1.75 the incoming shot dominates and can use normal placement, and the cue-only request needs no marks.
 */
export function test_viewer_inspector_mount_inspector_scene_transition(): Promise<void> {
  return verify();
}
