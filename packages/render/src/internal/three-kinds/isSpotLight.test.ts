import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isSpotLight } from "./isSpotLight";

describe("isSpotLight", (): void => {
  test("recognizes a spot light", (): void => {
    assert.equal(isSpotLight(new THREE.SpotLight()), true);
  });

  test("rejects the other lights", (): void => {
    for (const object of [new THREE.PointLight(), new THREE.DirectionalLight(), new THREE.RectAreaLight()])
      assert.equal(isSpotLight(object), false, object.type);
  });
});
