import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { supportsStockDisplayedMaterial } from "./supportsStockDisplayedMaterial";

describe("supportsStockDisplayedMaterial", (): void => {
  test("admits a rigid mesh with one stock material and stock hooks", (): void => {
    assert.equal(
      supportsStockDisplayedMaterial(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial())),
      true,
    );
  });

  test("refuses material arrays, unsupported surfaces and replaced draw or compile hooks", (): void => {
    const geometry: THREE.BoxGeometry = new THREE.BoxGeometry();
    const compiled: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    compiled.onBeforeCompile = (): void => {};
    const hooked: THREE.Mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial());
    hooked.onBeforeRender = (): void => {};
    for (const mesh of [
      new THREE.Mesh(geometry, [new THREE.MeshStandardMaterial()]),
      new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ transparent: true })),
      new THREE.Mesh(geometry, compiled),
      hooked,
    ])
      assert.equal(supportsStockDisplayedMaterial(mesh), false);
  });
});
