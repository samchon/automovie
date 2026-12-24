import assert from "node:assert/strict";
import { test } from "vitest";
import * as THREE from "three";

import { explainUnreadInstances } from "./explainUnreadInstances";

function instanced(material: THREE.Material | THREE.Material[]): THREE.InstancedMesh {
  return new THREE.InstancedMesh(new THREE.BoxGeometry(), material, 2);
}

test("reads a still instanced mesh whatever shades it", () => {
  assert.equal(explainUnreadInstances(instanced(new THREE.MeshStandardMaterial()), false), undefined);
  assert.equal(explainUnreadInstances(instanced([new THREE.MeshBasicMaterial(), new THREE.MeshLambertMaterial()]), false), undefined);
  assert.equal(explainUnreadInstances(instanced(new THREE.MeshStandardMaterial({ transparent: true })), false), undefined);
});

test("names no material, a shader hook and morph positions", () => {
  assert.equal(explainUnreadInstances(instanced([]), false), "no-material");
  const hooked: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
  hooked.onBeforeCompile = (): void => {};
  assert.equal(explainUnreadInstances(instanced(hooked), false), "custom-vertex-program");
  const morphed: THREE.InstancedMesh = instanced(new THREE.MeshStandardMaterial());
  morphed.geometry.morphAttributes.position = [new THREE.Float32BufferAttribute(new Float32Array(72), 3)];
  assert.equal(explainUnreadInstances(morphed, false), "instanced-morph-targets");
});

test("names a cyclic mesh whose materials carry no formation cycle patch", () => {
  assert.equal(explainUnreadInstances(instanced(new THREE.MeshStandardMaterial()), true), "formation-cycle-mismatch");
});
