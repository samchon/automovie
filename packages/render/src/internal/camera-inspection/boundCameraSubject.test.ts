import * as THREE from "three";

import { assert, test } from "../../../../../test/src/support/unit";
import { boundCameraSubject } from "./boundCameraSubject";

test("boundCameraSubject is the world box that holds every mesh", (): void => {
  function cube(x: number): THREE.Mesh {
    const mesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2));
    mesh.position.x = x;
    mesh.updateMatrixWorld();
    return mesh;
  }
  const box: THREE.Box3 | undefined = boundCameraSubject([cube(1), cube(-3)]);
  assert.deepEqual(box?.min.toArray(), [-4, -1, -1], "min");
  assert.deepEqual(box?.max.toArray(), [2, 1, 1], "max");
  assert.deepEqual(boundCameraSubject([]), undefined, "empty");
});
