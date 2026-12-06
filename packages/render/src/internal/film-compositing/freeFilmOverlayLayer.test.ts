import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { freeFilmOverlayLayer } from "./freeFilmOverlayLayer";

function layered(...layers: number[]): THREE.Object3D {
  const object: THREE.Object3D = new THREE.Object3D();
  object.layers.disableAll();
  for (const layer of layers) object.layers.enable(layer);
  return object;
}

describe("freeFilmOverlayLayer", (): void => {
  test("takes the highest layer neither the camera nor any nested object uses", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const parent: THREE.Object3D = layered(31);
    parent.add(layered(29));
    scene.add(parent);
    assert.equal(freeFilmOverlayLayer(scene, 1 << 30), 1 << 28);
  });

  test("returns the sign bit when layer 31 is free", (): void => {
    assert.equal(freeFilmOverlayLayer(new THREE.Scene(), 1), 1 << 31);
  });

  test("refuses when every layer is taken", (): void => {
    assert.throws(
      () => freeFilmOverlayLayer(new THREE.Scene(), -1),
      /^Error: The film response stage needs one renderer layer that no object uses to draw display overlays$/,
    );
  });
});
