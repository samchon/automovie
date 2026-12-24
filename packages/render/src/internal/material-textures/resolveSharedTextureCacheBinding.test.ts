import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieTextureReference } from "@automovie/interface";
import * as THREE from "three";

import type { ITextureCache } from "./ITextureCache";
import { createTextureCache } from "./createTextureCache";
import { resolveSharedTextureCacheBinding } from "./resolveSharedTextureCacheBinding";

describe("resolveSharedTextureCacheBinding", (): void => {
  function primed(): ITextureCache {
    const cache: ITextureCache = createTextureCache(async (): Promise<THREE.Texture> => new THREE.Texture());
    cache.sources.set("tile", new THREE.Texture());
    return cache;
  }

  test("shares one wrapper among equal object bindings and issues it once", (): void => {
    const cache: ITextureCache = primed();
    const a: THREE.Texture = resolveSharedTextureCacheBinding(cache, { asset: "tile", texCoord: 0, colorSpace: "srgb" });
    const b: THREE.Texture = resolveSharedTextureCacheBinding(cache, { colorSpace: "srgb", texCoord: 0, asset: "tile" });
    assert.equal(a, b);
    assert.equal(cache.issued.length, 1);
  });

  test("gives differing object bindings their own wrappers", (): void => {
    const cache: ITextureCache = primed();
    const srgb: THREE.Texture = resolveSharedTextureCacheBinding(cache, { asset: "tile", texCoord: 0, colorSpace: "srgb" });
    const linear: THREE.Texture = resolveSharedTextureCacheBinding(cache, { asset: "tile", texCoord: 0, colorSpace: "linear" });
    assert.notEqual(srgb, linear);
    assert.equal(cache.issued.length, 2);
  });

  test("keeps the binding a wrapper was issued for when its caller edits the object", (): void => {
    const cache: ITextureCache = primed();
    const edited: IAutoMovieTextureReference = {
      asset: "tile", texCoord: 0, colorSpace: "srgb",
      transform: { offset: { x: 0, y: 0 }, scale: { x: 1, y: 1 }, rotationDeg: 0 },
    };
    const first: THREE.Texture = resolveSharedTextureCacheBinding(cache, edited);
    edited.transform!.scale.x = 4;
    assert.notEqual(resolveSharedTextureCacheBinding(cache, edited), first);
  });

  test("never shares a bare asset-id binding", (): void => {
    const cache: ITextureCache = primed();
    assert.notEqual(resolveSharedTextureCacheBinding(cache, "tile"), resolveSharedTextureCacheBinding(cache, "tile"));
    assert.equal(cache.shared.size, 0);
    assert.equal(cache.issued.length, 2);
  });

  test("refuses a disposed cache even for a shared wrapper", (): void => {
    const cache: ITextureCache = primed();
    resolveSharedTextureCacheBinding(cache, { asset: "tile", texCoord: 0, colorSpace: "srgb" });
    cache.disposed = true;
    assert.throws(
      (): THREE.Texture => resolveSharedTextureCacheBinding(cache, { asset: "tile", texCoord: 0, colorSpace: "srgb" }),
      /already been disposed/,
    );
  });
});
