import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { supportsStockDisplayedSurface } from "./supportsStockDisplayedSurface";

describe("supportsStockDisplayedSurface", (): void => {
  test("admits each visible, opaque stock mesh material", (): void => {
    for (const material of [
      new THREE.MeshStandardMaterial(),
      new THREE.MeshPhysicalMaterial(),
      new THREE.MeshBasicMaterial(),
      new THREE.MeshLambertMaterial(),
      new THREE.MeshPhongMaterial({ side: THREE.DoubleSide }),
    ])
      assert.equal(supportsStockDisplayedSurface(material), true);
  });

  test("refuses custom shaders and every state that changes the displayed surface", (): void => {
    const hooked: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    hooked.onBeforeRender = (): void => {};
    const clipped: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    clipped.clippingPlanes = [new THREE.Plane()];
    const displaced: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({
      displacementMap: new THREE.Texture(),
    });
    for (const material of [
      new THREE.ShaderMaterial(),
      new THREE.MeshToonMaterial(),
      new THREE.MeshStandardMaterial({ visible: false }),
      new THREE.MeshStandardMaterial({ transparent: true }),
      new THREE.MeshStandardMaterial({ wireframe: true }),
      new THREE.MeshStandardMaterial({ alphaHash: true }),
      new THREE.MeshStandardMaterial({ alphaTest: 0.5 }),
      new THREE.MeshStandardMaterial({ side: THREE.BackSide }),
      hooked,
      clipped,
      displaced,
    ])
      assert.equal(supportsStockDisplayedSurface(material), false, material.type);
  });
});
