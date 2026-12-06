import type { IAutoMovieLightBase, IAutoMovieLightShadow } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildLight } from "./buildLight";

const base: IAutoMovieLightBase = {
  id: "key",
  color: { r: 1, g: 0.5, b: 0.25, a: null, hex: null },
  transform: {
    translation: { x: 0, y: 3, z: 0 },
    // A quarter turn about +X points local -Z straight down.
    rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
    scale: { x: 1, y: 1, z: 1 },
  },
  intensity: 4,
};

const shadow: IAutoMovieLightShadow = { mapSize: 1024, bias: -0.0005, normalBias: 0.02, near: 0.2, far: 25 };

describe("buildLight", (): void => {
  test("aims a directional or spot light along its own local -Z through a child target", (): void => {
    for (const built of [buildLight({ ...base, type: "directional" }), buildLight({ ...base, type: "spot", range: 9, coneAngle: 40 })]) {
      assert.ok(built instanceof THREE.DirectionalLight || built instanceof THREE.SpotLight);
      assert.equal(built.target.parent, built);
      assert.deepEqual(built.target.position.toArray(), [0, 0, -1]);
      built.updateMatrixWorld(true);
      const direction: THREE.Vector3 = new THREE.Vector3()
        .setFromMatrixPosition(built.target.matrixWorld)
        .sub(built.position);
      assert.ok(direction.distanceTo(new THREE.Vector3(0, -1, 0)) < 1e-12, `${direction.toArray()}`);
    }
  });

  test("copies the declared shadow onto a shadow-capable light and casts only when asked", (): void => {
    const lamp: THREE.Light = buildLight({ ...base, type: "point", range: 6, castShadow: true, shadow });
    assert.ok(lamp instanceof THREE.PointLight);
    assert.equal(lamp.castShadow, true);
    assert.deepEqual(lamp.shadow.mapSize.toArray(), [1024, 1024]);
    assert.deepEqual([lamp.shadow.bias, lamp.shadow.normalBias, lamp.shadow.camera.near, lamp.shadow.camera.far], [-0.0005, 0.02, 0.2, 25]);
    // The projection follows the near and far planes written.
    const fresh: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(90, 1, 0.2, 25);
    assert.ok(lamp.shadow.camera.projectionMatrix.equals(fresh.projectionMatrix));

    const sun: THREE.Light = buildLight({ ...base, type: "directional" });
    assert.equal(sun.castShadow, false);
    assert.ok(sun instanceof THREE.DirectionalLight);
    assert.deepEqual(sun.shadow.mapSize.toArray(), [512, 512]);
  });

  test("builds a panel at its extent without a target and installs the area lookup tables once", (): void => {
    const first: THREE.Light = buildLight({ ...base, type: "area", width: 2, height: 0.5 });
    assert.ok(first instanceof THREE.RectAreaLight);
    assert.deepEqual([first.width, first.height, first.children.length], [2, 0.5, 0]);
    assert.equal("LTC_FLOAT_1" in THREE.UniformsLib, true);
    const table: unknown = Reflect.get(THREE.UniformsLib, "LTC_FLOAT_1");
    buildLight({ ...base, type: "area", width: 1, height: 1 });
    // A second panel reuses the installed tables instead of rebuilding them.
    assert.equal(Reflect.get(THREE.UniformsLib, "LTC_FLOAT_1"), table);
  });
});
