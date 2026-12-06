import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ITextureCache } from "./ITextureCache";
import { createTextureCache } from "./createTextureCache";
import { describeTextureCacheSources } from "./describeTextureCacheSources";

describe("describeTextureCacheSources", (): void => {
  test("reads one record per decoded original, in decode order, naming its asset", (): void => {
    const cache: ITextureCache = createTextureCache(async (): Promise<THREE.Texture> => new THREE.Texture());
    cache.sources.set("b", new THREE.DataTexture(new Uint8Array(4 * 2 * 2), 2, 2));
    cache.sources.set("a", new THREE.DataTexture(new Uint8Array(4), 1, 1));
    assert.deepEqual(
      describeTextureCacheSources(cache).map((source): string => source.asset),
      ["b", "a"],
    );
  });

  test("refuses a disposed cache", (): void => {
    const cache: ITextureCache = createTextureCache(async (): Promise<THREE.Texture> => new THREE.Texture());
    cache.disposed = true;
    assert.throws((): unknown => describeTextureCacheSources(cache), /already been disposed/);
  });
});
