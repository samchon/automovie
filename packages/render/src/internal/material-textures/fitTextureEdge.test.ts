import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { fitTextureEdge } from "./fitTextureEdge";

describe("fitTextureEdge", (): void => {
  test("keeps an image that fits, and one without a size", (): void => {
    const texture: THREE.DataTexture = new THREE.DataTexture(new Uint8Array(16), 4, 1);
    const { image } = texture;
    assert.equal(fitTextureEdge(texture, "a", 4), null);
    assert.equal(texture.image, image);
    assert.equal(fitTextureEdge(new THREE.Texture(), "a", 4), null);
  });

  test("keeps every n-th texel of raw samples in their own type", (): void => {
    // Each texel holds its column and its row.
    const source: Uint16Array = Uint16Array.from({ length: 5 * 3 * 2 }, (_, i): number => {
      const texel: number = i >> 1;
      return i % 2 === 0 ? texel % 5 : Math.floor(texel / 5);
    });
    const texture: THREE.DataTexture = new THREE.DataTexture(source, 5, 3, THREE.RGFormat, THREE.HalfFloatType);
    const { version } = texture;
    assert.equal(fitTextureEdge(texture, "a", 3)?.code, "texture-reduced");
    const { width, height, data } = texture.image as { width: number; height: number; data: Uint16Array };
    assert.deepEqual([width, height], [3, 2]);
    assert.deepEqual(data, Uint16Array.of(0, 0, 2, 0, 4, 0, 0, 2, 2, 2, 4, 2));
    assert.ok(texture.version > version);
  });

  test("starts a compressed image at the first level that fits, and leaves out one without", (): void => {
    const levels = [8, 4, 2, 1].map((size) => ({ width: size, height: size, data: new Uint8Array(16) }));
    const make = (count: number): THREE.CompressedTexture =>
      new THREE.CompressedTexture(levels.slice(0, count) as THREE.CompressedTextureMipmap[], 8, 8, THREE.RGBA_ASTC_4x4_Format);
    const texture: THREE.CompressedTexture = make(4);
    assert.equal(fitTextureEdge(texture, "a", 5)?.code, "texture-reduced");
    assert.deepEqual(texture.mipmaps!.map(({ width }) => width), [4, 2, 1]);
    assert.deepEqual(texture.image, { width: 4, height: 4 });
    assert.equal(fitTextureEdge(make(1), "a", 5)?.code, "texture-missing");
  });

  test("leaves a picture of the platform to three.js, which draws it smaller", (): void => {
    const texture: THREE.Texture = new THREE.Texture();
    const image = { width: 16, height: 2 };
    texture.image = image;
    assert.equal(fitTextureEdge(texture, "a", 8)?.code, "texture-reduced");
    assert.equal(texture.image, image);
  });
});
