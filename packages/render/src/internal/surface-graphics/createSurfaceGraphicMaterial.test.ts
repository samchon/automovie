import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createSurfaceGraphicMaterial } from "./createSurfaceGraphicMaterial";

describe("createSurfaceGraphicMaterial", (): void => {
  test("draws an emissive graphic unlit at the colour times its white luminance", (): void => {
    const map: THREE.Texture = new THREE.Texture();
    const material: THREE.Material = createSurfaceGraphicMaterial({ kind: "emissive", luminance: 200 }, { r: 1, g: 0.5, b: 0.25, a: 0.5 }, map);
    assert.ok(material instanceof THREE.MeshBasicMaterial);
    assert.deepEqual(material.color.toArray(), [200, 100, 50]);
    assert.deepEqual([material.map, material.opacity, material.transparent, material.depthWrite], [map, 0.5, true, false]);
  });

  test("draws a printed graphic as a lit matte surface of the colour, opaque for a null alpha", (): void => {
    const material: THREE.Material = createSurfaceGraphicMaterial({ kind: "printed" }, { r: 0.2, g: 0.4, b: 0.6, a: null });
    assert.ok(material instanceof THREE.MeshLambertMaterial);
    assert.deepEqual(material.color.toArray(), [0.2, 0.4, 0.6]);
    assert.deepEqual([material.map, material.opacity, material.transparent, material.depthWrite], [null, 1, true, false]);
  });
});
