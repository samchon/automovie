import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { displacementReach } from "./displacementReach";

test("reaches the larger of the bias and the scaled top of the map", () => {
  assert.equal(displacementReach(new THREE.MeshStandardMaterial({ displacementScale: 0.2, displacementBias: 0.05 })), 0.25);
  assert.equal(displacementReach(new THREE.MeshStandardMaterial({ displacementScale: 0.2, displacementBias: -0.5 })), 0.5);
  assert.equal(displacementReach(new THREE.MeshStandardMaterial({ displacementScale: -1, displacementBias: 0.25 })), 0.75);
});

test("reads three's unit scale and zero bias when the material states none", () => {
  assert.equal(displacementReach(new THREE.MeshBasicMaterial()), 1);
});
