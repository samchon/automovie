import { test_viewer_inspector_mount_inspector_scene_trails as verify } from "../../../../../packages/viewer/test/integration/test_viewer_inspector_mount_inspector_scene_trails";

/**
 * The inspector mounts a selected world trail, then reads it across the same
 * hard-cut scope as Draw. A new request during a held seek discards the old
 * trail without painting it. Playback after clearing the trail places only its
 * displayed pose. Numeric trail reports follow the painted sample across the
 * cut and clear when the selection is removed.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the observed trail, the late request and the plain playback result.
 * @evidence contracts/development/testing.md#behavioral-verification Uses the normal inspector mount with controlled frame callbacks, the two-shot subject and an owner-controlled asynchronous seek.
 * @evidence contracts/development/testing.md#independent-expectations The fixture has a cut at output 2 s. The trail grid at 2 is 1.5, 2 and 2.5. The newer unselected request seeks to 3 and a later playhead tick seeks to 3.25. The output frames 36, 48 and 60 and the source shot clocks 2.5, 0 and 0.5 distinguish the entries. The placed seconds, source reads and post-paint reports distinguish restored and discarded work.
 */
export function test_viewer_inspector_mount_inspector_scene_trails(): Promise<void> {
  return verify();
}
