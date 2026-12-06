import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { writeTessellationGeometry } from "./writeTessellationGeometry";

test("writes positions, normals and indices into the given geometry", () => {
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  const written: THREE.BufferGeometry = writeTessellationGeometry(geometry, {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
    normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
    indices: [0, 1, 2],
  });
  assert.equal(written, geometry);
  assert.deepEqual([...geometry.getAttribute("position").array], [0, 0, 0, 1, 0, 0, 0, 1, 0]);
  assert.equal(geometry.getAttribute("position").itemSize, 3);
  assert.deepEqual([...geometry.getAttribute("normal").array], [0, 0, 1, 0, 0, 1, 0, 0, 1]);
  assert.deepEqual([...(geometry.getIndex()?.array ?? [])], [0, 1, 2]);
});
