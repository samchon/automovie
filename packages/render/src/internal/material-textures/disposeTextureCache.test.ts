import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ITextureCache } from "./ITextureCache";
import { createTextureCache } from "./createTextureCache";
import { disposeTextureCache } from "./disposeTextureCache";

describe("disposeTextureCache", (): void => {
  test("closes the cache at once and shares one completion across callers", async (): Promise<void> => {
    let disposals: number = 0;
    const texture: THREE.Texture = new THREE.Texture();
    texture.addEventListener("dispose", (): void => {
      ++disposals;
    });
    const cache: ITextureCache = createTextureCache(async (): Promise<THREE.Texture> => new THREE.Texture());
    cache.issued.push(texture);
    const first: Promise<void> = disposeTextureCache(cache);
    assert.equal(cache.disposed, true);
    assert.equal(disposeTextureCache(cache), first);
    await first;
    await disposeTextureCache(cache);
    assert.equal(disposals, 1);
  });

  test("keeps a failed release as the shared outcome", async (): Promise<void> => {
    const cause: Error = new Error("held");
    const texture: THREE.Texture = new THREE.Texture();
    texture.addEventListener("dispose", (): void => {
      throw cause;
    });
    const cache: ITextureCache = createTextureCache(async (): Promise<THREE.Texture> => new THREE.Texture());
    cache.issued.push(texture);
    await assert.rejects(disposeTextureCache(cache), (error: unknown): boolean => error === cause);
    await assert.rejects(disposeTextureCache(cache), (error: unknown): boolean => error === cause);
  });
});
