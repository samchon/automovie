import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { preparePopulationView } from "./preparePopulationView";

test("measures a group where a member may stand nearest, through either kind of camera", (): void => {
  const lens: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(90, 1, 0.5, 1000);
  lens.updateMatrixWorld();
  const view = preparePopulationView(lens, 100);
  const centre: THREE.Vector3 = new THREE.Vector3(0, 0, -20);
  // A field of 90 degrees shows 40 m at 20 m, so 2 m are 5 of its 100 pixels.
  assert.ok(Math.abs(view(centre, 1).projectedPixels - 5) < 1e-12);
  assert.ok(Math.abs(view(centre, 1, 10).projectedPixels - 10) < 1e-12);
  // A group around the camera is measured at its near plane.
  assert.ok(Math.abs(view(centre, 1, 30).projectedPixels - 200) < 1e-9);

  const parallel: THREE.OrthographicCamera = new THREE.OrthographicCamera(-20, 20, 20, -20, 0.5, 1000);
  parallel.updateMatrixWorld();
  assert.ok(Math.abs(preparePopulationView(parallel, 100)(centre, 1, 10).projectedPixels - 5) < 1e-12);
});
