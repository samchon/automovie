import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { witness } from "./witness";

describe("witness", (): void => {
  test("reports a successful witness with the point's coordinates and the separation", (): void => {
    assert.deepEqual(witness(new THREE.Vector3(1, 2, 3), 0.25), {
      success: true,
      type: "witness",
      point: { x: 1, y: 2, z: 3 },
      separation: 0.25,
    });
  });

  test("copies the point so a later move of the vector does not change the report", (): void => {
    const point: THREE.Vector3 = new THREE.Vector3(1, 2, 3);
    const outcome = witness(point, 0);
    point.set(9, 9, 9);
    assert.deepEqual((outcome as { point: unknown }).point, { x: 1, y: 2, z: 3 });
  });
});
