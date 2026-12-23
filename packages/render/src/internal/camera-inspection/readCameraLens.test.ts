import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import { readCameraLens } from "./readCameraLens";

describe("readCameraLens", (): void => {
  type Lens = AutoMovieRenderInspectionCamera.ILens;

  /** A camera of no kind with this projection. */
  function custom(projection: THREE.Matrix4): THREE.Camera {
    const camera: THREE.Camera = new THREE.Camera();
    camera.projectionMatrix.copy(projection);
    return camera;
  }

  function near(actual: number, expected: number): void {
    assert.ok(
      Math.abs(actual - expected) <= 1e-6 * Math.abs(expected),
      `${actual} is not ${expected}`,
    );
  }

  test("takes what a native camera states", (): void => {
    assert.deepEqual(readCameraLens(new THREE.PerspectiveCamera(40, 2, 0.1, 100)), {
      type: "perspective",
      fovDeg: 40,
      near: 0.1,
      far: 100,
    });
    assert.deepEqual(readCameraLens(new THREE.OrthographicCamera(-4, 4, 1, -2, 0.5, 20)), {
      type: "orthographic",
      height: 3,
      near: 0.5,
      far: 20,
    });
  });

  test("reads a perspective projection back from its matrix, whatever its factor", (): void => {
    const { projectionMatrix } = new THREE.PerspectiveCamera(40, 2, 0.1, 100);
    for (const factor of [1, 3, -2]) {
      const lens: Lens = readCameraLens(
        custom(projectionMatrix.clone().multiplyScalar(factor)),
      );
      assert.equal(lens.type, "perspective");
      near(lens.near, 0.1);
      near(lens.far, 100);
      near(lens.type === "perspective" ? lens.fovDeg : 0, 40);
    }
  });

  test("reads a parallel projection back from its matrix, a near plane behind the eye included", (): void => {
    for (const nearest of [0.1, -5]) {
      const lens: Lens = readCameraLens(
        custom(new THREE.OrthographicCamera(-4, 4, 1, -2, nearest, 100).projectionMatrix),
      );
      assert.equal(lens.type, "orthographic");
      near(lens.near, nearest);
      near(lens.far, 100);
      near(lens.type === "orthographic" ? lens.height : 0, 3);
    }
  });

  test("takes the depth range of the other graphics interface", (): void => {
    for (const matrix of [
      new THREE.Matrix4().makePerspective(-1, 1, 1, -1, 1, 50, THREE.WebGPUCoordinateSystem),
      new THREE.Matrix4().makeOrthographic(-1, 1, 1, -1, 1, 50, THREE.WebGPUCoordinateSystem),
    ]) {
      const camera: THREE.Camera = custom(matrix);
      camera.coordinateSystem = THREE.WebGPUCoordinateSystem;
      const lens: Lens = readCameraLens(camera);
      near(lens.near, 1);
      near(lens.far, 50);
    }
  });

  test("gives a projection without a far plane an infinite one", (): void => {
    const matrix: THREE.Matrix4 = new THREE.PerspectiveCamera(40, 2, 0.5, 100).projectionMatrix.clone();
    matrix.elements[10] = -1;
    matrix.elements[14] = -1;
    const lens: Lens = readCameraLens(custom(matrix));
    near(lens.near, 0.5);
    assert.equal(lens.far, Infinity);
  });
});
