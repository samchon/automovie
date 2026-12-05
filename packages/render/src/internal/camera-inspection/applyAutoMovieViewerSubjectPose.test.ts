import * as THREE from "three";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { applyAutoMovieViewerSubjectPose } from "./applyAutoMovieViewerSubjectPose";

describe("applyAutoMovieViewerSubjectPose", (): void => {
  /** Float error of the look-at rotation, unitless. */
  const DIRECTION_TOLERANCE: number = 1e-12;

  test("writes the eye, lens and clip planes and aims up-right at the target", (): void => {
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
    // A rolled up from an earlier pose must not carry over.
    camera.up.set(1, 0, 0);
    applyAutoMovieViewerSubjectPose(camera, {
      position: { x: 3, y: 0, z: 0 },
      target: { x: 0, y: 0, z: 0 },
      lens: { fovDeg: 40, aspect: 2 },
      near: 0.5,
      far: 80,
    });
    assert.deepEqual(camera.position.toArray(), [3, 0, 0]);
    assert.deepEqual([camera.fov, camera.aspect, camera.near, camera.far], [40, 2, 0.5, 80]);
    assert.deepEqual(camera.up.toArray(), [0, 1, 0]);
    const forward: THREE.Vector3 = camera.getWorldDirection(new THREE.Vector3());
    assert.ok(forward.distanceTo(new THREE.Vector3(-1, 0, 0)) <= DIRECTION_TOLERANCE);
    const up: THREE.Vector3 = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    assert.ok(up.distanceTo(new THREE.Vector3(0, 1, 0)) <= DIRECTION_TOLERANCE);
  });

  test("leaves the projection and world matrices current for the next draw", (): void => {
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
    applyAutoMovieViewerSubjectPose(camera, {
      position: { x: 0, y: 2, z: 5 },
      target: { x: 0, y: 2, z: 0 },
      lens: { fovDeg: 90, aspect: 2 },
      near: 1,
      far: 3,
    });
    // At 90 degrees the vertical focal length is 1; aspect 2 halves the
    // horizontal one; near 1 and far 3 give -(f+n)/(f-n) = -2.
    const projection: number[] = camera.projectionMatrix.elements;
    assert.ok(Math.abs(projection[0]! - 0.5) <= DIRECTION_TOLERANCE);
    assert.ok(Math.abs(projection[5]! - 1) <= DIRECTION_TOLERANCE);
    assert.equal(projection[10], -2);
    assert.deepEqual(new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld).toArray(), [0, 2, 5]);
  });
});
