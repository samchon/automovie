import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readInstancePlacement } from "./readInstancePlacement";

test("reads the placement written at an instance into the given matrix", () => {
  const mesh: THREE.InstancedMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(),
    new THREE.MeshBasicMaterial(),
    3,
  );
  const written: THREE.Matrix4 = new THREE.Matrix4().compose(
    new THREE.Vector3(1.5, -2, 4),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2),
    new THREE.Vector3(2, 2, 2),
  );
  mesh.setMatrixAt(2, written);
  const target: THREE.Matrix4 = new THREE.Matrix4();
  const read: THREE.Matrix4 = readInstancePlacement(mesh, 2, target);
  assert.equal(read, target);
  // Instance buffers hold Float32, so the read is the written matrix narrowed.
  assert.deepEqual(read.elements, Array.from(Float32Array.from(written.elements)));
  assert.deepEqual(
    readInstancePlacement(mesh, 0, new THREE.Matrix4()).elements,
    new THREE.Matrix4().elements,
  );
});
