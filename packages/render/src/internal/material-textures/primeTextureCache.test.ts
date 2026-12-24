import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import type { ITextureCache } from "./ITextureCache";
import { createTextureCache } from "./createTextureCache";
import { primeTextureCache } from "./primeTextureCache";

/** The faults that the source of each asset carries. */
function codes(cache: ITextureCache, ...assets: readonly string[]): readonly (readonly string[])[] {
  return assets.map((asset) => readDrawFaults(cache.sources.get(asset)!).map(({ code }) => code));
}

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

  test("reads the others beside an asset that fails, which carries its fault", async (): Promise<void> => {
    const cache: ITextureCache = createTextureCache(async (asset: string): Promise<THREE.Texture> => {
      if (asset !== "ok") throw new Error(asset);
      return new THREE.Texture();
    });
    await primeTextureCache(cache, ["x", "ok", "y"], []);
    assert.deepEqual(codes(cache, "x", "ok", "y"), [["texture-missing"], [], ["texture-missing"]]);
  });

  test("names every asset longer than the stated edge, and none when no edge is stated", async (): Promise<void> => {
    const load = async (asset: string): Promise<THREE.Texture> =>
      new THREE.DataTexture(new Uint8Array(4 * Number(asset)), Number(asset), 1);
    const narrow: ITextureCache = createTextureCache(load, 8);
    await primeTextureCache(narrow, ["8", "9", "16"], []);
    assert.deepEqual(codes(narrow, "8", "9", "16"), [[], ["texture-reduced"], ["texture-reduced"]]);
    const free: ITextureCache = createTextureCache(load);
    await primeTextureCache(free, ["16"], []);
    assert.deepEqual(codes(free, "16"), [[]]);
  });

  test("draws the first of two images carried under one id, and names it", async (): Promise<void> => {
    const cache: ITextureCache = createTextureCache(async (): Promise<THREE.Texture> => new THREE.Texture());
    await primeTextureCache(cache, ["img"], [
      { id: "img", mimeType: "image/png", data: "AAAA" },
      { id: "img", mimeType: "image/png", data: "BBBB" },
    ]);
    assert.equal(cache.origins.get("img"), "AAAA");
    // Neither of the two is a real image, so the first cannot be read either.
    assert.deepEqual(codes(cache, "img"), [["texture-missing", "texture-doubled"]]);
  });

  test("keeps an id loaded once when the same shot carries it later, and names it", async (): Promise<void> => {
    const loaded: THREE.Texture = new THREE.Texture();
    const cache: ITextureCache = createTextureCache(async (): Promise<THREE.Texture> => loaded);
    await primeTextureCache(cache, ["img"], []);
    await primeTextureCache(cache, ["img"], [{ id: "img", mimeType: "image/png", data: "AAAA" }]);
    assert.deepEqual([cache.origins.get("img"), cache.sources.get("img")], [null, loaded]);
    assert.deepEqual(codes(cache, "img"), [["texture-doubled"]]);
  });

  test("rejects rather than throws on a disposed cache", async (): Promise<void> => {
    const cache: ITextureCache = createTextureCache(async (): Promise<THREE.Texture> => new THREE.Texture());
    cache.disposed = true;
    const pending: Promise<void> = primeTextureCache(cache, ["a"], []);
    await assert.rejects(pending, /already been disposed/);
  });
});
