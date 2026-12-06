import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isPerspectiveCamera } from "./isPerspectiveCamera";

describe("isPerspectiveCamera", (): void => {
  test("recognizes a perspective camera and the array camera that derives from it", (): void => {
    assert.equal(isPerspectiveCamera(new THREE.PerspectiveCamera()), true);
    assert.equal(isPerspectiveCamera(new THREE.ArrayCamera()), true);
  });

  test("rejects an orthographic camera and a plain node", (): void => {
    for (const object of [new THREE.OrthographicCamera(), new THREE.Object3D()])
      assert.equal(isPerspectiveCamera(object), false, object.type);
  });
});
