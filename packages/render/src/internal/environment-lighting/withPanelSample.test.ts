import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { SHADOW_SOURCES } from "./SHADOW_SOURCES";
import { addPanelCaster } from "./addPanelCaster";
import { setShadowSource } from "./setShadowSource";
import { withPanelSample } from "./withPanelSample";

/** A strip two metres long and two centimetres high at three metres up, under a scale. */
function strip(): { scene: THREE.Scene; caster: THREE.PointLight } {
  const scene: THREE.Scene = new THREE.Scene();
  const light: THREE.RectAreaLight = new THREE.RectAreaLight(0xffffff, 1, 2, 0.02);
  light.position.y = 3;
  light.scale.setScalar(2);
  light.rotation.y = Math.PI / 2;
  const caster: THREE.PointLight = addPanelCaster(light);
  caster.castShadow = true;
  setShadowSource(caster.shadow, 0.2);
  scene.add(light);
  return { scene, caster };
}

describe("withPanelSample", (): void => {
  test("stands at the centre with the whole panel's softness for a frame of one sample", (): void => {
    const { scene, caster } = strip();
    withPanelSample(scene, 0, 1, (): void => {
      assert.ok(caster.getWorldPosition(new THREE.Vector3()).distanceTo(new THREE.Vector3(0, 3, 0)) < 1e-12);
      assert.equal(SHADOW_SOURCES.get(caster.shadow)?.size, 0.2);
    });
  });

  test("spreads the samples over the panel's own shape and gives each its share of the softness", (): void => {
    const { scene, caster } = strip();
    const places: THREE.Vector3[] = [];
    for (let index: number = 0; index < 16; ++index)
      withPanelSample(scene, index, 16, (): void => {
        places.push(new THREE.Vector3().setFromMatrixPosition(caster.matrixWorld));
        assert.equal(SHADOW_SOURCES.get(caster.shadow)?.size, 0.05);
      });
    const box: THREE.Box3 = new THREE.Box3().setFromPoints(places);
    // A quarter turn about Y lays the length along Z, and the scale is ignored.
    assert.ok(box.min.z >= -1 && box.max.z <= 1 && box.max.z - box.min.z > 1.7);
    assert.ok(box.min.y >= 2.99 && box.max.y <= 3.01);
    assert.ok(Math.max(Math.abs(box.min.x), Math.abs(box.max.x)) < 1e-12);
    // Each quarter of the length holds a quarter of the samples, give or take one.
    for (const quarter of [0, 1, 2, 3]) {
      const held: number = places.filter(({ z }): boolean => Math.floor((z + 1) * 2) === quarter).length;
      assert.ok(Math.abs(held - 4) <= 1, `${held} samples in quarter ${quarter}`);
    }
  });

  test("puts the caster and its softness back when the drawing fails", (): void => {
    const { scene, caster } = strip();
    assert.throws((): void => withPanelSample(scene, 5, 8, (): void => {
      assert.notEqual(caster.position.length(), 0);
      throw new Error("no picture");
    }), /no picture/u);
    assert.equal(caster.position.length(), 0);
    assert.equal(SHADOW_SOURCES.get(caster.shadow)?.size, 0.2);
  });
});
