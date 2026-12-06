import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { exactPaletteMaterial } from "./exactPaletteMaterial";

test("whitens an owned diffuse material in place", () => {
  const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ color: 0x336699 });
  assert.equal(exactPaletteMaterial(material, false), material);
  assert.equal(material.color.getHex(), 0xffffff);
});

test("whitens a clone of a borrowed material and leaves the original", () => {
  for (const material of [
    new THREE.MeshBasicMaterial({ color: 0x123456 }),
    new THREE.MeshLambertMaterial({ color: 0x123456 }),
    new THREE.MeshPhongMaterial({ color: 0x123456 }),
    new THREE.MeshToonMaterial({ color: 0x123456 }),
  ]) {
    const whitened: THREE.Material = exactPaletteMaterial(material, true);
    assert.notEqual(whitened, material);
    assert.equal(material.color.getHex(), 0x123456);
    assert.ok("color" in whitened && whitened.color instanceof THREE.Color);
    assert.equal(whitened.color.getHex(), 0xffffff);
  }
});

test("leaves a material without a diffuse channel as it is", () => {
  const depth: THREE.MeshDepthMaterial = new THREE.MeshDepthMaterial();
  assert.equal(exactPaletteMaterial(depth, false), depth);
});
