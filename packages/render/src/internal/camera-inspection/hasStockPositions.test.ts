import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { hasStockCameraAttribute } from "./hasStockCameraAttribute";
import { hasStockPositions } from "./hasStockPositions";

test("knows a plain mesh with stock positions", () => {
  assert.equal(hasStockPositions(new THREE.Mesh(new THREE.BoxGeometry())), true);
});

test("refuses subclasses, own vertex hooks, morph positions and overridden reads", () => {
  assert.equal(hasStockPositions(new THREE.SkinnedMesh(new THREE.BoxGeometry())), false);
  const hooked: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry());
  hooked.getVertexPosition = (index: number, target: THREE.Vector3): THREE.Vector3 => target.set(index, 0, 0);
  assert.equal(hasStockPositions(hooked), false);
  const morphed: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry());
  morphed.geometry.morphAttributes.position = [new THREE.Float32BufferAttribute(new Float32Array(72), 3)];
  assert.equal(hasStockPositions(morphed), false);
  const overridden: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry());
  overridden.geometry.attributes.position.getX = (): number => 0;
  assert.equal(hasStockPositions(overridden), false);
});

test("knows a stock attribute and refuses absent or overridden ones", () => {
  const attribute: THREE.BufferAttribute = new THREE.BufferAttribute(new Float32Array(3), 3);
  assert.equal(hasStockCameraAttribute(attribute), true);
  assert.equal(hasStockCameraAttribute(undefined), false);
  attribute.getW = (): number => 1;
  assert.equal(hasStockCameraAttribute(attribute), false);
  const accessed: THREE.BufferAttribute = new THREE.BufferAttribute(new Float32Array(3), 3);
  Object.defineProperty(accessed, "array", { get: (): Float32Array => new Float32Array(3) });
  assert.equal(hasStockCameraAttribute(accessed), false);
});
