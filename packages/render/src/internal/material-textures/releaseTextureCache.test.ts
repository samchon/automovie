import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ITextureCache } from "./ITextureCache";
import { createTextureCache } from "./createTextureCache";
import { decodeTextureCacheAsset } from "./decodeTextureCacheAsset";
import { releaseTextureCache } from "./releaseTextureCache";
import { resolveTextureCacheBinding } from "./resolveTextureCacheBinding";

function counted(disposals: THREE.Texture[]): THREE.Texture {
  const texture: THREE.Texture = new THREE.Texture();
  texture.addEventListener("dispose", (): void => {
    disposals.push(texture);
  });
  return texture;
}

describe("releaseTextureCache", (): void => {
  test("disposes every issued wrapper and decoded source once and empties the books", async (): Promise<void> => {
    const disposals: THREE.Texture[] = [];
    const source: THREE.Texture = counted(disposals);
    const cache: ITextureCache = createTextureCache(async (): Promise<THREE.Texture> => source);
    await decodeTextureCacheAsset(cache, "tile", undefined);
    const wrapper: THREE.Texture = resolveTextureCacheBinding(cache, "tile");
    wrapper.addEventListener("dispose", (): void => {
      disposals.push(wrapper);
    });
    await releaseTextureCache(cache);
    assert.deepEqual(disposals, [wrapper, source]);
    assert.equal(cache.issued.length, 0);
    assert.equal(cache.sources.size, 0);
    assert.equal(cache.pending.size, 0);
    assert.equal(cache.uncertainRetirements.size, 0);
  });

  test("awaits an in-flight decode and frees what it produced", async (): Promise<void> => {
    const disposals: THREE.Texture[] = [];
    const late: THREE.Texture = counted(disposals);
    let finish: (texture: THREE.Texture) => void = (): void => {};
    const gate: Promise<THREE.Texture> = new Promise<THREE.Texture>(
      (resolve: (texture: THREE.Texture) => void): void => {
        finish = resolve;
      },
    );
    const cache: ITextureCache = createTextureCache((): Promise<THREE.Texture> => gate);
    void decodeTextureCacheAsset(cache, "slow", undefined);
    let settled: boolean = false;
    const released: Promise<void> = releaseTextureCache(cache).then((): void => {
      settled = true;
    });
    await new Promise<void>((resolve: () => void): void => {
      setImmediate(resolve);
    });
    assert.equal(settled, false);
    finish(late);
    await released;
    assert.deepEqual(disposals, [late]);
  });

  test("keeps a failed wrapper uncertain and rethrows its cause; aggregates several", async (): Promise<void> => {
    const one: Error = new Error("one");
    const two: Error = new Error("two");
    const first: THREE.Texture = new THREE.Texture();
    const second: THREE.Texture = new THREE.Texture();
    first.addEventListener("dispose", (): void => {
      throw one;
    });
    const single: ITextureCache = createTextureCache(async (): Promise<THREE.Texture> => new THREE.Texture());
    single.issued.push(first);
    await assert.rejects(releaseTextureCache(single), (error: unknown): boolean => error === one);
    assert.deepEqual([...single.uncertainRetirements], [first]);

    second.addEventListener("dispose", (): void => {
      throw two;
    });
    const both: ITextureCache = createTextureCache(async (): Promise<THREE.Texture> => new THREE.Texture());
    both.issued.push(new THREE.Texture(), first, second);
    await assert.rejects(
      releaseTextureCache(both),
      (error: unknown): boolean =>
        error instanceof AggregateError &&
        error.message === "Texture cache retirement failed." &&
        error.errors[0] === one &&
        error.errors[1] === two,
    );
  });
});
