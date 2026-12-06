import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readShadowLightSource } from "./readShadowLightSource";

describe("readShadowLightSource", (): void => {
  test("names each punctual kind and carries the caller's identity and cast flag", (): void => {
    const cases: [THREE.Light, "point" | "directional" | "spot"][] = [
      [new THREE.PointLight(), "point"],
      [new THREE.DirectionalLight(), "directional"],
      [new THREE.SpotLight(), "spot"],
    ];
    for (const [light, type] of cases) {
      light.castShadow = true;
      assert.deepEqual(readShadowLightSource("id-" + type, light), {
        id: "id-" + type,
        type,
        castShadow: true,
      });
      light.castShadow = false;
      assert.deepEqual(readShadowLightSource("id-" + type, light), {
        id: "id-" + type,
        type,
        castShadow: false,
      });
    }
  });

  test("reads a hidden light by its flag alone", (): void => {
    const light: THREE.PointLight = new THREE.PointLight();
    light.visible = false;
    light.castShadow = true;
    assert.equal(readShadowLightSource("hidden", light)?.castShadow, true);
  });

  test("returns null for non-punctual lights and other objects", (): void => {
    const others: THREE.Object3D[] = [
      new THREE.AmbientLight(),
      new THREE.RectAreaLight(),
      new THREE.HemisphereLight(),
      new THREE.Object3D(),
      new THREE.Mesh(),
    ];
    for (const object of others)
      assert.equal(readShadowLightSource("x", object), null, object.type);
  });
});
