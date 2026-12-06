import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isRectAreaLight } from "./isRectAreaLight";

describe("isRectAreaLight", (): void => {
  test("recognizes a rectangular area light", (): void => {
    assert.equal(isRectAreaLight(new THREE.RectAreaLight()), true);
  });

  test("rejects the other lights", (): void => {
    for (const object of [new THREE.PointLight(), new THREE.SpotLight(), new THREE.DirectionalLight()])
      assert.equal(isRectAreaLight(object), false, object.type);
  });
});
