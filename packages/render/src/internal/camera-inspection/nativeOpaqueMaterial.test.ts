import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nativeOpaqueMaterial } from "./nativeOpaqueMaterial";

describe("nativeOpaqueMaterial", (): void => {
  test("accepts each stock opaque mesh material in its default state", (): void => {
    for (const material of [
      new THREE.MeshBasicMaterial(),
      new THREE.MeshStandardMaterial(),
      new THREE.MeshPhysicalMaterial(),
      new THREE.MeshLambertMaterial(),
      new THREE.MeshPhongMaterial(),
    ])
      assert.equal(nativeOpaqueMaterial(material), true);
  });

  test("refuses a material that is not one of the five stock mesh kinds", (): void => {
    assert.equal(nativeOpaqueMaterial(new THREE.MeshNormalMaterial()), false);
    assert.equal(nativeOpaqueMaterial(new THREE.ShaderMaterial()), false);
    class Custom extends THREE.MeshBasicMaterial {}
    assert.equal(nativeOpaqueMaterial(new Custom()), false);
  });

  test("refuses every state that changes how the surface covers what lies behind it", (): void => {
    const states: ((material: THREE.MeshStandardMaterial) => void)[] = [
      (material): void => { material.transparent = true; },
      (material): void => { material.opacity = 0.5; },
      (material): void => { material.side = THREE.DoubleSide; },
      (material): void => { material.alphaTest = 0.5; },
      (material): void => { material.wireframe = true; },
      (material): void => { material.polygonOffset = true; },
      (material): void => { material.depthWrite = false; },
      (material): void => { material.depthTest = false; },
      (material): void => { material.colorWrite = false; },
      (material): void => { material.blending = THREE.AdditiveBlending; },
      (material): void => { material.displacementMap = new THREE.Texture(); },
      (material): void => { material.clippingPlanes = [new THREE.Plane()]; },
      (material): void => { material.onBeforeCompile = (): void => {}; },
    ];
    for (const change of states) {
      const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
      change(material);
      assert.equal(nativeOpaqueMaterial(material), false);
    }
  });

  test("refuses a physical material that transmits light", (): void => {
    const material: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial();
    material.transmission = 0.5;
    assert.equal(nativeOpaqueMaterial(material), false);
  });
});
