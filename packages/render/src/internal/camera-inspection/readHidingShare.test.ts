import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { readHidingShare } from "./readHidingShare";

test("weighs a surface by what it hides", (): void => {
  assert.equal(readHidingShare(new THREE.MeshStandardMaterial()), 1);
  // Three ignores the opacity of a surface that is not blended.
  assert.equal(readHidingShare(new THREE.MeshStandardMaterial({ opacity: 0.25 })), 1);
  assert.equal(readHidingShare(new THREE.MeshStandardMaterial({ opacity: 0.25, transparent: true })), 0.25);
  assert.equal(readHidingShare(new THREE.MeshPhysicalMaterial({ transmission: 0.75 })), 0.25);
  assert.equal(readHidingShare(new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending })), 0);
});
