import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
