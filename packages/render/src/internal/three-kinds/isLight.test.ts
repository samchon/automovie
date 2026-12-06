import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isLight } from "./isLight";

describe("isLight", (): void => {
  test("recognizes every three light", (): void => {
    for (const object of [
      new THREE.AmbientLight(),
      new THREE.HemisphereLight(),
      new THREE.DirectionalLight(),
      new THREE.PointLight(),
      new THREE.SpotLight(),
      new THREE.RectAreaLight(),
      new THREE.LightProbe(),
    ])
      assert.equal(isLight(object), true, object.type);
  });

  test("rejects a light's target node, a mesh and a camera", (): void => {
    for (const object of [new THREE.DirectionalLight().target, new THREE.Mesh(), new THREE.PerspectiveCamera()])
      assert.equal(isLight(object), false, object.type);
  });
});
