import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { hasStockCameraBounds } from "./hasStockCameraBounds";

test("knows a plain mesh with stock geometry reads", () => {
  assert.equal(hasStockCameraBounds(new THREE.Mesh(new THREE.BoxGeometry())), true);
});

test("refuses a foreign subclass, accessor geometry and overridden bounds", () => {
  assert.equal(hasStockCameraBounds(new THREE.SkinnedMesh(new THREE.BoxGeometry())), false);
  const accessed: THREE.Mesh = new THREE.Mesh();
  const geometry: THREE.BoxGeometry = new THREE.BoxGeometry();
  Object.defineProperty(accessed, "geometry", { get: (): THREE.BoxGeometry => geometry });
  assert.equal(hasStockCameraBounds(accessed), false);
  const bounded: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry());
  bounded.geometry.computeBoundingBox = (): void => {};
  assert.equal(hasStockCameraBounds(bounded), false);
  const read: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry());
  read.geometry.attributes.position.getZ = (): number => 0;
  assert.equal(hasStockCameraBounds(read), false);
});
