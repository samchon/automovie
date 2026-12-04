import { test_viewer_inspector_mount_inspector_scene_lifecycle as verify } from "../../../../../packages/viewer/test/integration/test_viewer_inspector_mount_inspector_scene_lifecycle";

/**
 * The inspector's scene mount keeps one renderer and one frame loop alive
 * across mount, dispose and mount on one canvas, draws only when something
 * changed, and answers a refused request with the request it still draws.
 *
 * Scenarios:
 *
 * 1. Mount, dispose before arrival, and mount again. The second mount admits a
 *    declared contact kind before any contact mark appears and gives its name
 *    to the selection panel.
 * 2. The first frame renders once at the address's second; a frame with nothing
 *    changed renders nothing; a new canvas size resizes the renderer and
 *    renders again.
 * 3. Playing, frames 500 ms apart advance the playhead half a second each and seek
 *    the instance there; past the end the playhead stops at the duration.
 * 4. A request whose mark pattern matches no kind is refused with the request
 *    still drawn. A declared contact pattern is accepted on a silent frame,
 *    then gains one legend entry at the requested contact second.
 * 5. A pending seek blocks other seeks and drawing. The completed seek draws the
 *    expired contact frame with an empty legend, then the next frame seeks to
 *    the newest second.
 * 6. Dispose with a seek pending cancels the pending frame, removes the
 *    inspection's objects from the scene, disposes the renderer and the
 *    instance once, and the seek resolving afterwards draws nothing; a second
 *    dispose does nothing. A third mount on the same host leaves exactly one
 *    renderer alive.
 * 7. A subject whose creation fails, and one whose duration is zero, report the
 *    reason, create no renderer that stays alive and dispose the instance they
 *    got.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names overlapping mounts, ownership of disposal and the ready scene facts.
 * @evidence contracts/development/testing.md#behavioral-verification Settles two scene producers with a controlled renderer and frame queue, then inspects disposal, queued work and facts of the surviving mount.
 * @evidence contracts/development/testing.md#independent-expectations The first producer resolves after its mount is disposed, so only the second instance can report. The second fixture declares contact, named paths and a front view regardless of the first instance.
 */
export function test_viewer_inspector_mount_inspector_scene_lifecycle(): Promise<void> {
  return verify();
}
