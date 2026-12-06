import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admits } from "./admits";

function instanced(material: THREE.Material | THREE.Material[]): THREE.InstancedMesh {
  return new THREE.InstancedMesh(new THREE.BoxGeometry(), material, 2);
}

test("admits a still instanced mesh of stock displayed materials", () => {
  assert.equal(admits(instanced(new THREE.MeshStandardMaterial()), false), true);
  assert.equal(admits(instanced([new THREE.MeshBasicMaterial(), new THREE.MeshLambertMaterial()]), false), true);
});

test("refuses no material, a shader hook, a render hook, morph positions or a non-stock surface", () => {
  assert.equal(admits(instanced([]), false), false);
  const hooked: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
  hooked.onBeforeCompile = (): void => {};
  assert.equal(admits(instanced(hooked), false), false);
  const rendered: THREE.InstancedMesh = instanced(new THREE.MeshStandardMaterial());
  rendered.onBeforeRender = (): void => {};
  assert.equal(admits(rendered, false), false);
  const morphed: THREE.InstancedMesh = instanced(new THREE.MeshStandardMaterial());
  morphed.geometry.morphAttributes.position = [new THREE.Float32BufferAttribute(new Float32Array(72), 3)];
  assert.equal(admits(morphed, false), false);
  assert.equal(admits(instanced(new THREE.MeshStandardMaterial({ transparent: true })), false), false);
});

test("refuses a cyclic mesh whose materials carry no formation cycle patch", () => {
  assert.equal(admits(instanced(new THREE.MeshStandardMaterial()), true), false);
});
