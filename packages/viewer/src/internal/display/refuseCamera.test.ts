import assert from "node:assert/strict";
import { test } from "vitest";
import * as THREE from "three";

import { refuseCamera } from "./refuseCamera";

test("takes every camera with a place and a projection that can be undone", (): void => {
  for (const camera of [
    new THREE.PerspectiveCamera(50, 2, 0.001, 100_000),
    new THREE.OrthographicCamera(-500, 500, 300, -300, -10, 10_000),
    new THREE.Camera(),
  ])
    assert.equal(refuseCamera(camera), null);
});

test("names what cannot draw and why", (): void => {
  const flat: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
  flat.name = "seat";
  flat.scale.x = 0;
  flat.updateMatrixWorld();
  assert.match(refuseCamera(flat)!, /"seat".*place.*flattens/u);
  // A canvas without a width gives an aspect of 0, and a frame may have no height.
  for (const lens of [
    new THREE.PerspectiveCamera(50, 0),
    new THREE.OrthographicCamera(-1, 1, 1, 1),
  ])
    assert.match(refuseCamera(lens)!, /projection.*flattens/u);
});
