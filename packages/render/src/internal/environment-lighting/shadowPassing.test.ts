import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { shadowPassing } from "./shadowPassing";

test("passes a glass's transmission, everything through a glow, and nothing through a solid", (): void => {
  assert.equal(shadowPassing(new THREE.MeshStandardMaterial()), -1);
  assert.equal(shadowPassing(new THREE.MeshPhysicalMaterial({ transmission: 0.9 })), 0.9);
  assert.equal(shadowPassing(new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.3 })), 0);
  assert.equal(shadowPassing(new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending })), 1);
  assert.equal(shadowPassing(new THREE.ShaderMaterial({ transparent: true })), 1);
});
