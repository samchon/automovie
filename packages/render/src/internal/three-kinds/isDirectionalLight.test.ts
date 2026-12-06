import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isDirectionalLight } from "./isDirectionalLight";

describe("isDirectionalLight", (): void => {
  test("recognizes a directional light", (): void => {
    assert.equal(isDirectionalLight(new THREE.DirectionalLight()), true);
  });

  test("rejects the other lights", (): void => {
    for (const object of [new THREE.PointLight(), new THREE.SpotLight(), new THREE.RectAreaLight(), new THREE.AmbientLight()])
      assert.equal(isDirectionalLight(object), false, object.type);
  });
});
