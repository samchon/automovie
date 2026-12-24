import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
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

  test("makes a failed load a texel that carries its fault to every clone", async (): Promise<void> => {
    const cache: ITextureCache = createTextureCache(async (): Promise<THREE.Texture> => {
      throw new Error("404");
    });
    const texture: THREE.Texture = await decodeTextureCacheAsset(cache, "gone", undefined);
    assert.equal(cache.sources.get("gone"), texture);
    for (const held of [texture, texture.clone()]) {
      const [fault, ...others] = readDrawFaults(held);
      assert.deepEqual([fault?.code, fault?.about, others.length], ["texture-missing", "gone", 0]);
      assert.match(fault!.message, /404/u);
    }
  });
});
