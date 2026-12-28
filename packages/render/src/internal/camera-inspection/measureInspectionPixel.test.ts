import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderInspectionCamera } from "../../index";

describe("AutoMovieRenderInspectionCamera.measurePixel", (): void => {
  const measure = AutoMovieRenderInspectionCamera.measurePixel;

  test("grows with the depth in a perspective picture", (): void => {
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 100);
    camera.position.set(3, 1, 8);
    camera.updateMatrixWorld(true);
    const span = (depth: number): number =>
      (2 * depth * Math.tan(Math.PI / 9)) / 360;
    for (const depth of [0.5, 8, 50])
      assert.ok(
        nclose(
          measure(camera, { x: 3, y: 1, z: 8 - depth }, 360),
          span(depth),
          1e-9,
        ),
        String(depth),
      );
  });

  test("is the same at every depth of a parallel picture", (): void => {
    const camera: THREE.OrthographicCamera = new THREE.OrthographicCamera(-3, 3, 2, -2, 0.1, 100);
    camera.rotation.y = Math.PI / 2;
    camera.updateMatrixWorld(true);
    for (const x of [-1, -90])
      assert.ok(nclose(measure(camera, { x, y: 0.5, z: 0 }, 100), 0.04, 1e-9), String(x));
  });

  test("reads any other camera by its projection", (): void => {
    const camera: THREE.Camera = new THREE.Camera();
    camera.projectionMatrix.makeScale(1, 0.5, -0.01);
    camera.updateMatrixWorld(true);
    assert.ok(nclose(measure(camera, { x: 0, y: 0, z: -5 }, 200), 0.02, 1e-9));
  });
});
