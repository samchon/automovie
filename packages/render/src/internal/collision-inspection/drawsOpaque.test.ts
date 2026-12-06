import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { drawsOpaque } from "./drawsOpaque";

describe("drawsOpaque", (): void => {
  test("calls a material opaque when it neither blends nor transmits", (): void => {
    for (const material of [
      new THREE.MeshBasicMaterial(),
      new THREE.MeshStandardMaterial({ opacity: 0.5 }),
      new THREE.MeshPhysicalMaterial({ transmission: 0 }),
      new THREE.ShaderMaterial(),
    ])
      assert.equal(drawsOpaque(material), true, material.type);
  });

  test("refuses a blended material whatever its opacity", (): void => {
    assert.equal(drawsOpaque(new THREE.MeshBasicMaterial({ transparent: true })), false);
    assert.equal(drawsOpaque(new THREE.MeshStandardMaterial({ transparent: true, opacity: 1 })), false);
  });

  test("refuses a physical material with any transmission", (): void => {
    assert.equal(drawsOpaque(new THREE.MeshPhysicalMaterial({ transmission: 1e-6 })), false);
    assert.equal(drawsOpaque(new THREE.MeshPhysicalMaterial({ transmission: 1 })), false);
  });
});
