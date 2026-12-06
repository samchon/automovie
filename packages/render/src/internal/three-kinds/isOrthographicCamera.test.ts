import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isOrthographicCamera } from "./isOrthographicCamera";

describe("isOrthographicCamera", (): void => {
  test("recognizes an orthographic camera", (): void => {
    assert.equal(isOrthographicCamera(new THREE.OrthographicCamera()), true);
  });

  test("rejects perspective cameras and a plain node", (): void => {
    for (const object of [new THREE.PerspectiveCamera(), new THREE.ArrayCamera(), new THREE.Object3D()])
      assert.equal(isOrthographicCamera(object), false, object.type);
  });
});
