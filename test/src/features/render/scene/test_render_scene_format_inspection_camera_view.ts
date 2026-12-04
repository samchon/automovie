import { TestValidator } from "@nestia/e2e";

import { formatInspectionCameraView } from "../../../../../packages/render/src/internal/camera-inspection/formatInspectionCameraView";

/**
 * `formatInspectionCameraView` writes a recorded camera as a fixed view text
 * that draws it again.
 *
 * Scenarios:
 *
 * 1. A perspective camera at (0, 0, 5) looking at the origin with +Y up is
 *    `0,0,5:0,0,0`.
 * 2. An orthographic one adds its scale, `@ortho=0.1`.
 * 3. An up that is not the one +Y implies is written, `@up=1,0,0`, and so is the
 *    up of a camera looking straight down, which +Y cannot imply.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The three camera cases describe the default up vector, the orthographic scale, and the explicit up vectors needed to reproduce an inspection camera.
 * @evidence contracts/development/testing.md#behavioral-verification Checks that the fixed-view text retains the camera position, target, scale, and up vector required by the selected projection and direction.
 * @evidence contracts/development/testing.md#independent-expectations Compares with literal view strings that name the positions, `@ortho=0.1`, and both explicit up vectors.
 */
export function test_render_scene_format_inspection_camera_view(): void {
  function camera(patch: {
    position?: { x: number; y: number; z: number };
    up?: { x: number; y: number; z: number };
    projection?: "perspective" | "orthographic";
    metresPerPixel?: number | null;
  }) {
    return {
      view: "x",
      projection: patch.projection ?? "perspective",
      position: patch.position ?? { x: 0, y: 0, z: 5 },
      target: { x: 0, y: 0, z: 0 },
      up: patch.up ?? { x: 0, y: 1, z: 0 },
      fovDeg: 40,
      metresPerPixel: patch.metresPerPixel ?? null,
      near: 0.1,
      far: 100,
    };
  }
  TestValidator.equals(
    "perspective",
    formatInspectionCameraView(camera({})),
    "0,0,5:0,0,0",
  );
  TestValidator.equals(
    "orthographic",
    formatInspectionCameraView(
      camera({ projection: "orthographic", metresPerPixel: 0.1 }),
    ),
    "0,0,5:0,0,0@ortho=0.1",
  );
  TestValidator.equals(
    "other up",
    formatInspectionCameraView(camera({ up: { x: 1, y: 0, z: 0 } })),
    "0,0,5:0,0,0@up=1,0,0",
  );
  TestValidator.equals(
    "straight down",
    formatInspectionCameraView(
      camera({ position: { x: 0, y: 5, z: 0 }, up: { x: 0, y: 0, z: -1 } }),
    ),
    "0,5,0:0,0,0@up=0,0,-1",
  );
}
