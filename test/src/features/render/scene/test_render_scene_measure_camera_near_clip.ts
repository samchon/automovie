import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

import { measureCameraNearClip } from "../../../../../packages/render/src/internal/camera-inspection/measureCameraNearClip";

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
 * 4. A custom reader moves one indexed corner from 0.15 m to 0.05 m from the
 *    camera when the second triangle reads it.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The camera cases state near-plane distance, subject location, triangle budgets, and refused subject geometry.
 * @evidence contracts/development/testing.md#behavioral-verification Checks that a far cube stays clear, a nearby face and a later custom corner are clipped at the measured depth, and unsupported geometry or invalid budgets prevent measurement.
 * @evidence contracts/development/testing.md#independent-expectations Uses the difference between a 0.1 m near plane and a 0.05 m camera-to-surface distance to expect a 0.05 m clipped depth.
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

  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(
      [-0.01, -0.01, 0.4, 0.01, -0.01, 0.4, 0.01, 0.01, 0.4, -0.01, 0.01, 0.4],
      3,
    ),
  );
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.boundingBox = new THREE.Box3(
    new THREE.Vector3(-0.01, -0.01, 0.39),
    new THREE.Vector3(0.01, 0.01, 0.5),
  );
  const mesh: THREE.Mesh = new LaterCornerMesh(
    geometry,
    new THREE.MeshBasicMaterial(),
  );
  mesh.updateMatrixWorld(true);
  const later = measureCameraNearClip({
    camera: camera(0.55),
    meshes: [mesh],
    triangleBudget: 2,
  });
  TestValidator.predicate(
    "custom repeated corner crosses the near plane",
    later.success &&
      later.type === "clipped" &&
      later.triangles === 2 &&
      Math.abs(later.depth - 0.05) < DEPTH_TOLERANCE &&
      Math.abs(later.point.z - 0.5) < DEPTH_TOLERANCE &&
      Math.abs(later.cut.z - 0.45) < DEPTH_TOLERANCE,
  );
}

/** Tolerance of the intrusion depth, metres. */
const DEPTH_TOLERANCE: number = 1e-6;

class LaterCornerMesh extends THREE.Mesh {
  private seen: boolean = false;

  public override getVertexPosition(
    index: number,
    target: THREE.Vector3,
  ): THREE.Vector3 {
    const point: THREE.Vector3 = super.getVertexPosition(index, target);
    if (index === 0) {
      if (this.seen) point.z = 0.5;
      this.seen = true;
    }
    return point;
  }
}
