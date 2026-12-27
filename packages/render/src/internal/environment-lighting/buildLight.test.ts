import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieLightBase, IAutoMovieLightShadow } from "@automovie/interface";
import * as THREE from "three";

import { readLightKind } from "../light-kinds/readLightKind";
import { buildLight } from "./buildLight";
import { readShadowLightSource } from "./readShadowLightSource";
import { applySceneLightState } from "./applySceneLightState";
import { FittedSunShadow } from "./FittedSunShadow";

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
  test("fixes an asymmetric camera in world space while preserving the parent's aim and reset", (): void => {
    const directional: IAutoMovieLightShadow.IDirectional = {
      anchor: { x: 8, y: 2, z: 0 }, left: -2, right: 3, bottom: -1, top: 4,
    };
    const lamp = { ...base, type: "directional" as const, castShadow: true, shadow: { ...shadow, directional } };
    const sun: THREE.Light = buildLight(lamp);
    assert.ok(sun instanceof THREE.DirectionalLight);
    const parent: THREE.Group = new THREE.Group();
    parent.add(sun);
    const expected: THREE.OrthographicCamera = new THREE.OrthographicCamera(-2, 3, 4, -1, 0.2, 25);
    for (const turn of [0, Math.PI / 2, -0.7]) {
      parent.rotation.z = turn;
      parent.position.set(7, 9, turn);
      applySceneLightState(sun, lamp);
      parent.updateMatrixWorld(true);
      const start: THREE.Vector3 = sun.getWorldPosition(new THREE.Vector3());
      const aim: THREE.Vector3 = sun.target.getWorldPosition(new THREE.Vector3()).sub(start);
      assert.ok(start.distanceTo(new THREE.Vector3(8, 2, 0)) < 1e-12);
      assert.ok(aim.distanceTo(new THREE.Vector3(AutoMovieGeometryMath.sin(turn), -AutoMovieGeometryMath.cos(turn), 0)) < 1e-12);
      assert.ok(sun.shadow.camera.projectionMatrix.equals(expected.projectionMatrix));
    }
    // Without bounds its maps follow the camera, and it stands against its light.
    applySceneLightState(sun, { ...lamp, shadow });
    parent.updateMatrixWorld(true);
    assert.ok(sun.shadow instanceof FittedSunShadow);
    assert.ok(sun.getWorldPosition(new THREE.Vector3()).distanceTo(new THREE.Vector3(-AutoMovieGeometryMath.sin(-0.7), AutoMovieGeometryMath.cos(-0.7), 0)) < 1e-12);
    applySceneLightState(sun, { ...lamp, castShadow: false, shadow });
    parent.updateMatrixWorld(true);
    assert.equal(sun.shadow instanceof FittedSunShadow, false);
    assert.deepEqual(sun.position.toArray(), [0, 3, 0]);
    assert.deepEqual([sun.shadow.camera.left, sun.shadow.camera.right], [-5, 5]);
    sun.dispose();
  });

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

  test("lets a panel cast through a black point light at its centre, which is no light of its own", (): void => {
    const panel: THREE.Light = buildLight({ ...base, type: "area", width: 2, height: 0.5, castShadow: true, shadow });
    const [caster] = panel.children;
    assert.ok(caster instanceof THREE.PointLight && caster.castShadow);
    // three.js draws a map of its own for no area light.
    assert.equal(panel.castShadow, false);
    assert.deepEqual([caster.intensity, caster.color.getHex(), caster.shadow.mapSize.x], [0, 0, 1024]);
    assert.equal(readLightKind(caster), null);
    assert.deepEqual(readShadowLightSource("panel", panel), { id: "panel", type: "area", castShadow: true });
    applySceneLightState(panel, { ...base, type: "area", width: 2, height: 0.5 });
    assert.equal(caster.castShadow, false);
    assert.equal(panel.children.length, 1);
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
