import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";

import { createViewerCameraState } from "./createViewerCameraState";

const crop = {
  enabled: true,
  fullWidth: 1200,
  fullHeight: 800,
  offsetX: 140,
  offsetY: 100,
  width: 820,
  height: 560,
};

/** Install the same local transform and crop on either native lens. */
function pose(camera: THREE.PerspectiveCamera | THREE.OrthographicCamera): void {
  camera.position.set(3, -2, 6);
  camera.quaternion.set(0, 0, 1, 0);
  camera.scale.set(2, 1, 3);
  camera.up.set(0, 0, 1);
  camera.layers.set(7);
  camera.zoom = 1.25;
  camera.setViewOffset(1200, 800, 140, 100, 820, 560);
}

void test("restores a perspective crop and native lens without borrowing its live transform", () => {
  const camera = new THREE.PerspectiveCamera(54, 1.5, 0.25, 80);
  pose(camera);
  camera.aspect = 1.8;
  camera.filmGauge = 42;
  camera.filmOffset = 2;
  camera.focus = 12;
  camera.updateProjectionMatrix();
  const state = createViewerCameraState({ camera });
  const saved = state.capture();
  assert.equal(saved.type, "PerspectiveCamera");
  assert.deepEqual(saved.position, [3, -2, 6]);
  assert.deepEqual(saved.quaternion, [0, 0, 1, 0]);
  assert.deepEqual(saved.scale, [2, 1, 3]);
  assert.deepEqual(saved.up, [0, 0, 1]);
  assert.equal(saved.layers, 128);
  assert.deepEqual(saved.view, crop);
  assert.deepEqual(saved.lens, {
    kind: "perspective", fov: 54, aspect: 1.8, near: 0.25, far: 80,
    zoom: 1.25, filmGauge: 42, filmOffset: 2, focus: 12,
  });
  camera.position.set(-4, 0, 1);
  camera.zoom = 2;
  camera.clearViewOffset();
  assert.deepEqual(saved.position, [3, -2, 6]);
  assert.equal(saved.view?.enabled, true);
  state.restore(saved);
  assert.deepEqual(state.capture(), saved);
  assert.deepEqual(camera.projectionMatrix.toArray(), saved.projection);
});

void test("distinguishes an orthographic crop that is disabled from one that is absent", () => {
  const camera = new THREE.OrthographicCamera(-3, 4, 2, -2, 0, 90);
  pose(camera);
  const owner = createViewerCameraState({ camera });
  const original = owner.capture();
  assert.deepEqual(original.lens, {
    kind: "orthographic", left: -3, right: 4, top: 2, bottom: -2,
    near: 0, far: 90, zoom: 1.25,
  });
  assert.deepEqual(original.view, crop);
  camera.clearViewOffset();
  const disabled = owner.capture();
  assert.deepEqual(disabled.view, { ...crop, enabled: false });
  camera.view = null;
  camera.updateProjectionMatrix();
  const absent = owner.capture();
  assert.equal(absent.view, null);
  for (const state of [original, absent, disabled]) {
    owner.restore(state);
    assert.deepEqual(owner.capture(), state);
  }
});

void test("rejects invalid transfers without altering the resident camera", () => {
  const camera = new THREE.PerspectiveCamera();
  pose(camera);
  const owner = createViewerCameraState({ camera });
  const current = owner.capture();
  const manual = new THREE.Matrix4().fromArray(current.projection);
  manual.elements[0]! += 1;
  const invalid: AutoMovieViewerDisplay.ICameraStateSnapshot[] = [
    { ...current, type: "OrthographicCamera" },
    { ...current, quaternion: [0, 0, 0, 0] },
    { ...current, scale: [2, 0, 3] },
    { ...current, up: [0, 0, 0] },
    { ...current, projection: new THREE.Matrix4().multiplyScalar(0).toArray() },
    { ...current, view: { ...crop, width: 0 } },
    { ...current, lens: { ...current.lens, zoom: -1 } },
    { ...current, projection: manual.toArray() },
  ];
  for (const transfer of invalid) {
    assert.throws(() => owner.restore(transfer), /transfer|projection/i);
    assert.deepEqual(owner.capture(), current);
  }
});

void test("refuses externally owned matrices, parent transforms and unknown classes", () => {
  const camera = new THREE.PerspectiveCamera();
  const owner = createViewerCameraState({ camera });
  const saved = owner.capture();
  camera.matrixAutoUpdate = false;
  assert.throws(owner.capture, /detached auto-updating/);
  assert.throws(() => owner.restore(saved), /detached auto-updating/);
  camera.matrixAutoUpdate = true;
  camera.matrixWorldAutoUpdate = false;
  assert.throws(owner.capture, /detached auto-updating/);
  camera.matrixWorldAutoUpdate = true;
  const parent = new THREE.Group();
  parent.add(camera);
  assert.throws(owner.capture, /detached auto-updating/);
  camera.removeFromParent();
  camera.projectionMatrix.elements[0]! += 1;
  assert.throws(owner.capture, /custom projection/i);
  assert.throws(
    createViewerCameraState({ camera: new THREE.Camera() }).capture,
    /Perspective\/Orthographic/,
  );
});
