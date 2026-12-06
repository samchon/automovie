import type { IAutoMovieInspectionCamera } from "@automovie/interface";
import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { observedProjection } from "./observedProjection";

test("records the picture size, both matrices and the layer mask", () => {
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(50, 2, 0.1, 100);
  camera.position.set(1, 2, 3);
  camera.updateMatrixWorld();
  camera.layers.enable(3);
  const identity: IAutoMovieInspectionCamera.IProjectionIdentity | undefined = observedProjection(camera, { width: 640, height: 320 });
  assert.deepEqual(identity, {
    width: 640,
    height: 320,
    worldToView: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -1, -2, -3, 1],
    viewToClip: [...camera.projectionMatrix.elements],
    layers: 0b1001,
  });
  assert.notEqual(identity?.viewToClip, camera.projectionMatrix.elements);
});

test("names no projection for a singular view or projection", () => {
  const camera: THREE.OrthographicCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  camera.scale.set(1, 0, 1);
  camera.updateMatrixWorld();
  assert.equal(observedProjection(camera, { width: 8, height: 8 }), undefined);
  const flat: THREE.OrthographicCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  flat.projectionMatrix.elements[0] = 0;
  assert.equal(observedProjection(flat, { width: 8, height: 8 }), undefined);
});
