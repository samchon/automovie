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

  test("reads a large texture at some texels all over it", (): void => {
    // Every second column is white, and the lower half has blue as well.
    const [width, height]: readonly [number, number] = [256, 256];
    const texels: Uint8Array = Uint8Array.from({ length: 4 * width * height }, (_: unknown, at: number): number => {
      const texel: number = at >> 2;
      if ((at & 3) === 2) return texel < (width * height) / 2 ? 255 : 0;
      return (at & 3) === 3 || texel % 2 === 0 ? 255 : 0;
    });
    let reads: number = 0;
    const counted: Uint8Array = new Proxy(texels, {
      get: (target: Uint8Array, key: string | symbol): unknown => {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(target, key, target);
      },
    });
    const mean: THREE.Color = readInspectorTextureMean(new THREE.DataTexture(counted, width, height), false)!;
    assert.equal(reads, 3 * 4096);
    // A field shows 256 steps, so a hundredth is not seen.
    assert.ok(nclose(mean.r, 0.5, 0.01) && nclose(mean.g, 0.5, 0.01) && nclose(mean.b, 0.5, 0.01), mean.toArray().join(" "));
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

test("a small texture converts just the distinct bytes it uses", () => {
  const texture = new THREE.DataTexture(Uint8Array.of(0, 255, 0, 255), 1, 1);
  let reads = 0;
  Object.defineProperty(texture, "colorSpace", {
    get() { ++reads; return THREE.SRGBColorSpace; },
  });
  const mean = readInspectorTextureMean(texture, false);
  assert.equal(mean?.getHex(), 0x00ff00);
  assert.equal(reads, 2);
});
