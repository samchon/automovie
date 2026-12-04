import { test_viewer_inspector_mount_inspector_scene_camera_identity as verify } from "../../../../../packages/viewer/test/integration/test_viewer_inspector_mount_inspector_scene_camera_identity";

/**
 * The inspector submits stable inspection camera IDs while drawing each new
 * pose and projection through the applied view.
 *
 * Scenarios:
 *
 * 1. Eight placements of the same moving named view draw through one camera.
 * 2. The named view takes the placed film lens after a lens change.
 * 3. Two fixed orthographic views share a new camera and take their own scale
 *    and up direction. Returning to the named view reuses its perspective
 *    camera, and the film view submits the subject's delivery camera.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the camera identity, motion, projection and delivery-camera cases observed at the renderer.
 * @evidence contracts/development/testing.md#behavioral-verification Mounts a subject through the public inspector, seeks or changes its request, and observes the cameras the paint path submits to the host renderer.
 * @evidence contracts/development/testing.md#independent-expectations A five-metre eye distance and 2:1 raster give horizontal NDC of -seconds / (10 × tan(fov / 2)). The fixed views project a literal world point from their stated world metres per pixel and roll.
 */
export function test_viewer_inspector_mount_inspector_scene_camera_identity(): Promise<void> {
  return verify();
}
