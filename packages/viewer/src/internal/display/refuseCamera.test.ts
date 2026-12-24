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
  const lost: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(50, NaN);
  assert.match(refuseCamera(lost)!, /projection.*not finite/u);
});
