import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isPointLight } from "./isPointLight";

describe("isPointLight", (): void => {
  test("recognizes a point light", (): void => {
    assert.equal(isPointLight(new THREE.PointLight()), true);
  });

  test("rejects a spot light, which three does not derive from the point light, and the other lights", (): void => {
    for (const object of [new THREE.SpotLight(), new THREE.DirectionalLight(), new THREE.RectAreaLight()])
      assert.equal(isPointLight(object), false, object.type);
  });
});
