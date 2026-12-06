import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ITextureCache } from "./ITextureCache";
import { createTextureCache } from "./createTextureCache";
import { primeTextureCache } from "./primeTextureCache";

describe("primeTextureCache", (): void => {
  test("loads each distinct named asset once and skips empty slots", async (): Promise<void> => {
    const loaded: string[] = [];
    const cache: ITextureCache = createTextureCache(async (asset: string): Promise<THREE.Texture> => {
      loaded.push(asset);
      return new THREE.Texture();
    });
    await primeTextureCache(
      cache,
      ["a", null, { asset: "a", texCoord: 0, colorSpace: "srgb" }, undefined, "b"],
      [],
    );
    await primeTextureCache(cache, ["b"], []);
    assert.deepEqual(loaded, ["a", "b"]);
    assert.deepEqual([...cache.origins], [["a", null], ["b", null]]);
  });

  test("names every asset that failed to decode", async (): Promise<void> => {
    const cache: ITextureCache = createTextureCache(async (asset: string): Promise<THREE.Texture> => {
      if (asset !== "ok") throw new Error(asset);
      return new THREE.Texture();
    });
    await assert.rejects(
      primeTextureCache(cache, ["x", "ok", "y"], []),
      /^Error: Texture assets could not be decoded: x, y\.$/,
    );
    assert.equal(cache.sources.has("ok"), true);
  });

  test("refuses one id carried as two different images before decoding", async (): Promise<void> => {
    let calls: number = 0;
    const cache: ITextureCache = createTextureCache(async (): Promise<THREE.Texture> => {
      ++calls;
      return new THREE.Texture();
    });
    await assert.rejects(
      primeTextureCache(cache, ["img"], [
        { id: "img", mimeType: "image/png", data: "AAAA" },
        { id: "img", mimeType: "image/png", data: "BBBB" },
      ]),
      /Texture asset "img" names two different carried images\./,
    );
    assert.equal(calls, 0);
    assert.equal(cache.origins.size, 0);
  });

  test("refuses an id loaded once and later carried in the same shot", async (): Promise<void> => {
    const cache: ITextureCache = createTextureCache(async (): Promise<THREE.Texture> => new THREE.Texture());
    await primeTextureCache(cache, ["img"], []);
    await assert.rejects(
      primeTextureCache(cache, ["img"], [{ id: "img", mimeType: "image/png", data: "AAAA" }]),
      /Texture asset "img" names different images in one shot\./,
    );
    assert.equal(cache.origins.get("img"), null);
  });

  test("rejects rather than throws on a disposed cache", async (): Promise<void> => {
    const cache: ITextureCache = createTextureCache(async (): Promise<THREE.Texture> => new THREE.Texture());
    cache.disposed = true;
    const pending: Promise<void> = primeTextureCache(cache, ["a"], []);
    await assert.rejects(pending, /already been disposed/);
  });
});
