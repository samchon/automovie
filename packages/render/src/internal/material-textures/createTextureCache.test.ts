import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ITextureCache } from "./ITextureCache";
import { createTextureCache } from "./createTextureCache";

describe("createTextureCache", (): void => {
  test("holds the loader and starts live and empty", (): void => {
    const load = async (): Promise<THREE.Texture> => new THREE.Texture();
    const cache: ITextureCache = createTextureCache(load);
    assert.equal(cache.load, load);
    assert.equal(cache.disposed, false);
    assert.equal(cache.disposal, undefined);
    for (const size of [
      cache.pending.size,
      cache.sources.size,
      cache.origins.size,
      cache.issued.length,
      cache.uncertainRetirements.size,
      cache.shared.size,
    ])
      assert.equal(size, 0);
  });
});
