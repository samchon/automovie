import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { innermost } from "./innermost";

test("measures the signed distance of the box corner deepest along the plane normal", () => {
  const box: THREE.Box3 = new THREE.Box3(new THREE.Vector3(-1, 0, 2), new THREE.Vector3(3, 4, 5));
  // n = +x, constant -10: the max-x corner at x = 3 sits 7 behind the plane.
  assert.equal(innermost(box, new THREE.Plane(new THREE.Vector3(1, 0, 0), -10)), -7);
  // n = -y, constant 1: the min-y corner gives -0 + 1.
  assert.equal(innermost(box, new THREE.Plane(new THREE.Vector3(0, -1, 0), 1)), 1);
  // n = (0, 0.6, -0.8): picks max y and min z.
  assert.ok(Math.abs(innermost(box, new THREE.Plane(new THREE.Vector3(0, 0.6, -0.8), 0)) - (0.6 * 4 - 0.8 * 2)) < 1e-15);
});
