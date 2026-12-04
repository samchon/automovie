import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

import { measureCameraFrameEdge } from "../../../../../packages/render/src/internal/camera-inspection/measureCameraFrameEdge";

/**
 * `measureCameraFrameEdge` measures where the sides of the delivered frame cut
 * a subject.
 *
 * Scenarios:
 *
 * 1. A unit cube at the origin, seen from 5 m through a 90 degree square lens,
 *    lies inside the frame, whose half-width at the cube is 5 m.
 * 2. The cube moved to x = 10, wholly beyond the right edge, crosses the right
 *    side only; the cube at x = 5, straddling it, does too.
 * 3. A subject refused by the mesh listing has no measurable bounds.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The camera scenario defines a square 90 degree lens, its 5 m placement, the subject offsets, and an unsupported control.
 * @evidence contracts/development/testing.md#behavioral-verification Checks that the centered cube is inside, the offset cubes cross the right edge only, and an unsupported scene has no measurable bounds.
 * @evidence contracts/development/testing.md#independent-expectations Uses the 5 m half-width at the cube center from the 45 degree half-angle to distinguish the centered, straddling, and outside cube locations.
 */
export function test_render_scene_measure_camera_frame_edge(): void {
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
    90,
    1,
    0.1,
    100,
  );
  camera.position.set(0, 0, 5);
  camera.updateMatrixWorld(true);
  function cube(x: number): THREE.Mesh {
    const mesh: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial(),
    );
    mesh.position.x = x;
    mesh.updateMatrixWorld(true);
    return mesh;
  }
  function measure(x: number) {
    return measureCameraFrameEdge({
      camera,
      meshes: [cube(x)],
      triangleBudget: 1000,
    });
  }
  const inside = measure(0);
  TestValidator.equals("inside", inside.success ? inside.type : null, "inside");
  for (const x of [10, 5]) {
    const result = measure(x);
    TestValidator.equals(
      `crossed at ${x}`,
      result.success && result.type === "crossed"
        ? result.crossings.map((crossing): string => crossing.side)
        : null,
      ["right"],
    );
  }
  TestValidator.equals(
    "refused",
    measureCameraFrameEdge({
      camera,
      meshes: undefined,
      triangleBudget: 1000,
    }).success,
    false,
  );
}
