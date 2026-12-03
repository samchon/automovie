import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

import { measureCameraNearClip } from "../../../../../packages/render/src/scene/inspection/internal/measureCameraNearClip";

/** Tolerance of the intrusion depth, metres. */
const DEPTH_TOLERANCE: number = 1e-6;

/**
 * `measureCameraNearClip` measures how far a subject's surface reaches in front
 * of the delivery near plane inside the frame.
 *
 * Scenarios:
 *
 * 1. A unit cube seen from 5 m, with the near plane at 0.1 m, is clear.
 * 2. The same camera 0.05 m from the cube's front face is clipped by 0.1 - 0.05 =
 *    0.05 m, the deepest point lying on that face.
 * 3. A budget of no triangles is over budget once triangles must be examined, as
 *    in the clipped camera; a negative budget and a refused subject are
 *    unmeasured.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The camera cases state near-plane distance, subject location, triangle budgets, and refused subject geometry.
 * @evidence contracts/development/testing.md#behavioral-verification Checks that a far cube stays clear, a nearby face is clipped by the measured depth, and unsupported geometry or invalid budgets prevent measurement.
 * @evidence contracts/development/testing.md#independent-expectations Uses the difference between a 0.1 m near plane and a 0.05 m camera-to-face distance to expect a 0.05 m clipped depth.
 */
export function test_render_scene_measure_camera_near_clip(): void {
  const cube: THREE.Mesh = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial(),
  );
  cube.updateMatrixWorld(true);
  function camera(z: number): THREE.PerspectiveCamera {
    const result: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
      60,
      1,
      0.1,
      100,
    );
    result.position.set(0, 0, z);
    result.updateMatrixWorld(true);
    return result;
  }
  TestValidator.equals(
    "clear",
    measureCameraNearClip({
      camera: camera(5),
      meshes: [cube],
      triangleBudget: 1000,
    }).type,
    "clear",
  );
  const clipped = measureCameraNearClip({
    camera: camera(0.55),
    meshes: [cube],
    triangleBudget: 1000,
  });
  TestValidator.predicate(
    "clipped",
    clipped.success &&
      clipped.type === "clipped" &&
      Math.abs(clipped.depth - 0.05) < DEPTH_TOLERANCE &&
      Math.abs(clipped.point.z - 0.5) < DEPTH_TOLERANCE,
  );
  TestValidator.equals(
    "over budget",
    measureCameraNearClip({
      camera: camera(0.55),
      meshes: [cube],
      triangleBudget: 0,
    }).type,
    "over-budget",
  );
  TestValidator.equals(
    "negative budget",
    measureCameraNearClip({
      camera: camera(5),
      meshes: [cube],
      triangleBudget: -1,
    }).type,
    "unmeasured",
  );
  TestValidator.equals(
    "refused subject",
    measureCameraNearClip({
      camera: camera(5),
      meshes: undefined,
      triangleBudget: 1000,
    }).type,
    "unmeasured",
  );
}
