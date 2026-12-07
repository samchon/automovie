import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { readBoundFormationCycle } from "./readBoundFormationCycle";

describe("readBoundFormationCycle", (): void => {
  test("reads the cycle the formation owner bound to the object", (): void => {
    const object: THREE.Object3D = new THREE.Object3D();
    const cycle = { samples: 4 };
    object.userData.automovieFormationCycle = cycle;
    assert.equal(readBoundFormationCycle(object), cycle);
  });

  test("reads null for an object without one", (): void => {
    assert.equal(readBoundFormationCycle(new THREE.Object3D()), null);
  });
});
