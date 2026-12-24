import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import * as THREE from "three";
import { describe, test } from "vitest";

import { readInspectorTextureMean } from "./readInspectorTextureMean";

describe("readInspectorTextureMean", (): void => {
  test("averages linear texels as they are", (): void => {
    const texture: THREE.DataTexture = new THREE.DataTexture(
      new Float32Array([0.2, 0.4, 0, 1, 0.6, 0, 1, 1]),
      2,
      1,
      THREE.RGBAFormat,
      THREE.FloatType,
    );
    const mean: THREE.Color = readInspectorTextureMean(texture, false)!;
    assert.ok(nclose(mean.r, 0.4, 1e-6));
    assert.ok(nclose(mean.g, 0.2, 1e-6));
    assert.ok(nclose(mean.b, 0.5, 1e-6));
  });

  test("leaves out what a cutout hides", (): void => {
    const leaf: THREE.DataTexture = new THREE.DataTexture(
      new Uint8Array([0, 255, 0, 255, 0, 0, 0, 0]),
      2,
      1,
    );
    assert.equal(readInspectorTextureMean(leaf, true)!.g, 1);
    assert.ok(nclose(readInspectorTextureMean(leaf, false)!.g, 0.5, 1e-12));
    const nothing: THREE.DataTexture = new THREE.DataTexture(
      new Uint8Array([9, 9, 9, 0]),
      1,
      1,
    );
    assert.equal(readInspectorTextureMean(nothing, true), null);
  });

  test("reads the smallest level a texture carries", (): void => {
    const texture: THREE.DataTexture = new THREE.DataTexture(
      new Uint8Array(16),
      2,
      2,
    );
    texture.mipmaps = [
      { data: new Uint8Array(16), width: 2, height: 2 },
      { data: new Uint8Array([255, 0, 0, 255]), width: 1, height: 1 },
    ];
    assert.deepEqual(readInspectorTextureMean(texture, false)!.toArray(), [
      1, 0, 0,
    ]);
  });

  test("reads no texture without texels", (): void => {
    assert.equal(readInspectorTextureMean(new THREE.Texture(), false), null);
  });
});
