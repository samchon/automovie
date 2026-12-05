import { test_viewer_root_create_camera_state as verify } from "../../../../../packages/viewer/src/display/test_viewer_root_create_camera_state.test";

/**
 * Native camera transfer preserves film/view-offset lenses and transforms,
 * refusing invalid or unsupported state before resident mutation. These cases
 * observe CPU camera state without a renderer or Human fixture.
 *
 * Scenarios:
 *
 * 1. Perspective and orthographic lenses, cropped views, TRS and layers match
 *    authored values before and after transfer.
 * 2. A changed class or degenerate or invalid restore fields refuse without
 *    changing the resident state; disabled and absent views remain supported.
 * 3. Manual matrix ownership, parenting, custom projection and an unsupported
 *    camera class refuse capture or restore.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Transfers native perspective and orthographic state, including integer crops, transforms and layers, with atomic refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls native capture and restore on CPU camera objects with supported and independently invalid classes, transforms and projection ownership.
 * @evidence contracts/development/testing.md#independent-expectations Explicit lens, crop, transform and layer values give coordinate-level expectations. The resident state comparison catches any mutation after refusing an invalid restore.
 */
export function test_viewer_root_create_camera_state(): Promise<void> {
  return verify();
}
