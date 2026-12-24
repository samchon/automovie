import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { fitCameraAspect } from "./fitCameraAspect";

describe("fitCameraAspect", (): void => {
  test("keeps a perspective camera's angle and lens shift", (): void => {
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(90, 1, 0.1, 100);
    camera.filmOffset = 7;
    camera.updateProjectionMatrix();
    assert.equal(fitCameraAspect(camera, 2), true);
    // At 90 degrees the focal scale is 1 high and 1 / 2 wide.
    assert.ok(Math.abs(camera.projectionMatrix.elements[5]! - 1) < 1e-12);
    assert.ok(Math.abs(camera.projectionMatrix.elements[0]! - 0.5) < 1e-12);
    // 7 of 35 mm shift the sides by a fifth of the depth, a tenth of their half.
    assert.ok(Math.abs(camera.projectionMatrix.elements[8]! - 0.1) < 1e-12);
    assert.equal(fitCameraAspect(camera, 2), false);
  });

  test("shows more to both sides of an orthographic camera's middle, not a stretched picture", (): void => {
    const camera: THREE.OrthographicCamera = new THREE.OrthographicCamera(1, 5, 2, -2, 0, 10);
    camera.updateProjectionMatrix();
    assert.equal(fitCameraAspect(camera, 1), false);
    assert.equal(fitCameraAspect(camera, 3), true);
    assert.deepEqual([camera.left, camera.right, camera.top, camera.bottom], [-3, 9, 2, -2]);
    assert.ok(Math.abs(camera.projectionMatrix.elements[0]! - 1 / 6) < 1e-12);
  });

  test("comes to rest at an aspect that rounds", (): void => {
    const camera: THREE.OrthographicCamera = new THREE.OrthographicCamera(0.1, 0.7, 0.3, -0.4);
    assert.equal(fitCameraAspect(camera, 16 / 9), true);
    assert.equal(fitCameraAspect(camera, 16 / 9), false);
  });

  test("leaves a projection only its owner knows", (): void => {
    const camera: THREE.Camera = new THREE.Camera();
    const before: number[] = [...camera.projectionMatrix.elements];
    assert.equal(fitCameraAspect(camera, 2), false);
    assert.deepEqual(camera.projectionMatrix.elements, before);
  });
});
