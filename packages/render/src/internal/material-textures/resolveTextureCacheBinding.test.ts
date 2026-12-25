import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { ITextureCache } from "./ITextureCache";
import { createTextureCache } from "./createTextureCache";
import { resolveTextureCacheBinding } from "./resolveTextureCacheBinding";

describe("resolveTextureCacheBinding", (): void => {
  test("issues a fresh clone over the primed source for each binding", (): void => {
    const cache: ITextureCache = createTextureCache(async (): Promise<THREE.Texture> => new THREE.Texture());
    const source: THREE.Texture = new THREE.Texture();
    cache.sources.set("tile", source);
    const first: THREE.Texture = resolveTextureCacheBinding(cache, "tile");
    const second: THREE.Texture = resolveTextureCacheBinding(cache, {
      asset: "tile",
      texCoord: 0,
      colorSpace: "srgb",
    });
    assert.notEqual(first, source);
    assert.notEqual(first, second);
    assert.equal(first.source, source.source);
    assert.equal(second.source, source.source);
    assert.deepEqual(cache.issued, [first, second]);
  });

  test("lends one copy in bytes of a deep image to every sRGB binding", (): void => {
    const cache: ITextureCache = createTextureCache(async (): Promise<THREE.Texture> => new THREE.Texture());
    const deep: THREE.DataTexture = new THREE.DataTexture(
      Uint16Array.from([0, 0.5, 1, 1], (value: number): number => THREE.DataUtils.toHalfFloat(value)),
      1, 1, THREE.RGBAFormat, THREE.HalfFloatType,
    );
    cache.sources.set("tile", deep);
    const [first, second, linear]: THREE.Texture[] = (["srgb", "srgb", "linear"] as const).map(
      (colorSpace): THREE.Texture => resolveTextureCacheBinding(cache, { asset: "tile", texCoord: 0, colorSpace }),
    );
    assert.equal(first!.source, second!.source);
    assert.equal(first!.type, THREE.UnsignedByteType);
    assert.deepEqual([...(first as THREE.DataTexture).image.data!], [0, 128, 255, 255]);
    assert.equal(linear!.source, deep.source);
    assert.equal(linear!.type, THREE.HalfFloatType);
    // The copy is released with the wrappers.
    assert.equal(cache.issued.length, 4);
  });

  test("refuses an asset that was never primed", (): void => {
    const cache: ITextureCache = createTextureCache(async (): Promise<THREE.Texture> => new THREE.Texture());
    assert.throws(
      (): THREE.Texture => resolveTextureCacheBinding(cache, "floor"),
      /Texture asset "floor" was never primed into this shot cache\./,
    );
    assert.equal(cache.issued.length, 0);
  });

  test("refuses a disposed cache", (): void => {
    const cache: ITextureCache = createTextureCache(async (): Promise<THREE.Texture> => new THREE.Texture());
    cache.sources.set("tile", new THREE.Texture());
    cache.disposed = true;
    assert.throws((): THREE.Texture => resolveTextureCacheBinding(cache, "tile"), /already been disposed/);
  });
});
