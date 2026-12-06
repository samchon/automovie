import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ITextureCache } from "./ITextureCache";
import { createTextureCache } from "./createTextureCache";
import { decodeTextureCacheAsset } from "./decodeTextureCacheAsset";

describe("decodeTextureCacheAsset", (): void => {
  test("loads an asset once, registering the decode before the loader runs", async (): Promise<void> => {
    const loaded: string[] = [];
    const texture: THREE.Texture = new THREE.Texture();
    const cache: ITextureCache = createTextureCache(async (asset: string): Promise<THREE.Texture> => {
      loaded.push(asset);
      return texture;
    });
    const first: Promise<THREE.Texture> = decodeTextureCacheAsset(cache, "wood", undefined);
    assert.equal(cache.pending.get("wood"), first);
    assert.deepEqual(loaded, []);
    const second: Promise<THREE.Texture> = decodeTextureCacheAsset(cache, "wood", undefined);
    assert.equal(second, first);
    assert.equal(await first, texture);
    assert.deepEqual(loaded, ["wood"]);
    assert.equal(cache.sources.get("wood"), texture);
  });

  test("keeps a failed load pending and records no source", async (): Promise<void> => {
    const cause: Error = new Error("404");
    const cache: ITextureCache = createTextureCache(async (): Promise<THREE.Texture> => {
      throw cause;
    });
    await assert.rejects(decodeTextureCacheAsset(cache, "gone", undefined), (error: unknown): boolean => error === cause);
    assert.equal(cache.pending.has("gone"), true);
    assert.equal(cache.sources.has("gone"), false);
  });
});
