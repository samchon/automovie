import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { ITextureCache } from "./ITextureCache";
import { assertTextureCacheLive } from "./assertTextureCacheLive";
import { createTextureCache } from "./createTextureCache";

describe("assertTextureCacheLive", (): void => {
  test("admits a live cache and refuses a disposed one", (): void => {
    const cache: ITextureCache = createTextureCache(
      async (): Promise<THREE.Texture> => new THREE.Texture(),
    );
    assert.doesNotThrow((): void => assertTextureCacheLive(cache));
    cache.disposed = true;
    assert.throws(
      (): void => assertTextureCacheLive(cache),
      /This shot texture cache has already been disposed\./,
    );
  });
});
