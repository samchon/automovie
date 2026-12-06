import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isCamera } from "./isCamera";

describe("isCamera", (): void => {
  test("recognizes perspective, orthographic and array cameras", (): void => {
    for (const object of [new THREE.PerspectiveCamera(), new THREE.OrthographicCamera(), new THREE.ArrayCamera()])
      assert.equal(isCamera(object), true, object.type);
  });

  test("rejects a cube camera, which is a node holding six cameras, and plain nodes", (): void => {
    const cube: THREE.CubeCamera = new THREE.CubeCamera(0.1, 10, new THREE.WebGLCubeRenderTarget(1));
    for (const object of [cube, new THREE.Object3D(), new THREE.Mesh()]) assert.equal(isCamera(object), false, object.type);
  });
});
