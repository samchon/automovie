import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieInspectionCamera } from "@automovie/interface";
import * as THREE from "three";

import { resolveInspectionViewRecord } from "./resolveInspectionViewRecord";

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

test("records a perspective view's pose, lens and projection identity", () => {
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(40, 2, 0.1, 100);
  camera.position.set(0, 1, 5);
  const record: IAutoMovieInspectionCamera = resolveInspectionViewRecord("front", camera, { width: 200, height: 100 });
  assert.equal(record.view, "front");
  assert.equal(record.projection, "perspective");
  assert.deepEqual(record.position, { x: 0, y: 1, z: 5 });
  assert.deepEqual(record.target, { x: 0, y: 1, z: 4 });
  assert.deepEqual(record.up, { x: 0, y: 1, z: 0 });
  assert.deepEqual([record.fovDeg, record.metresPerPixel, record.near, record.far], [40, null, 0.1, 100]);
  assert.deepEqual([record.projectionIdentity?.width, record.projectionIdentity?.height], [200, 100]);
});

test("records a camera of another class that hangs on a turned support", () => {
  const support: THREE.Object3D = new THREE.Object3D();
  const camera: THREE.Camera = new THREE.Camera();
  camera.projectionMatrix.copy(new THREE.PerspectiveCamera(40, 2, 0.5, 20).projectionMatrix);
  support.add(camera);
  support.position.set(3, 0, 0);
  support.rotation.y = Math.PI / 2;
  const record: IAutoMovieInspectionCamera = resolveInspectionViewRecord("film", camera, { width: 200, height: 100 });
  assert.deepEqual([record.projection, record.metresPerPixel], ["perspective", null]);
  assert.deepEqual(record.position, { x: 3, y: 0, z: 0 });
  near(record.target.x, 2);
  near(record.fovDeg!, 40);
  near(record.near, 0.5);
  assert.ok(Math.abs(record.far - 20) < 1e-10);
});

test("records an orthographic view's scale and a supplied target", () => {
  const camera: THREE.OrthographicCamera = new THREE.OrthographicCamera(-4, 4, 2, -2, 0.5, 20);
  camera.rotation.x = -Math.PI / 2;
  const record: IAutoMovieInspectionCamera = resolveInspectionViewRecord("top@ortho", camera, { width: 400, height: 200 }, { x: 1, y: 0, z: 1 });
  assert.equal(record.projection, "orthographic");
  assert.deepEqual([record.fovDeg, record.metresPerPixel], [null, 4 / 200]);
  assert.deepEqual(record.target, { x: 1, y: 0, z: 1 });
  // Looking down, the camera's up is world -z.
  near(record.up.x, 0);
  near(record.up.y, 0);
  near(record.up.z, -1);
});
