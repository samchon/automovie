import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { markChanged } from "./markChanged";

test("flags the positions for upload and refreshes the bounds", () => {
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  const position: THREE.BufferAttribute = new THREE.BufferAttribute(new Float32Array([0, 0, 0, 2, 4, 6]), 3);
  geometry.setAttribute("position", position);
  markChanged(geometry);
  assert.equal(position.version, 1);
  assert.deepEqual(geometry.boundingBox?.max.toArray(), [2, 4, 6]);
  assert.deepEqual(geometry.boundingSphere?.center.toArray(), [1, 2, 3]);
});

test("flags the shared buffer of interleaved line segment starts", () => {
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  const buffer: THREE.InterleavedBuffer = new THREE.InterleavedBuffer(new Float32Array([0, 0, 0, 1, 1, 1]), 6);
  geometry.setAttribute("instanceStart", new THREE.InterleavedBufferAttribute(buffer, 3, 0));
  const position: THREE.BufferAttribute = new THREE.BufferAttribute(new Float32Array([0, 0, 0]), 3);
  geometry.setAttribute("position", position);
  markChanged(geometry);
  assert.equal(buffer.version, 1);
  assert.equal(position.version, 0);
});
