import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { IFilmMediumPass } from "./IFilmMediumPass";
import { prepareFilmMediumTarget } from "./prepareFilmMediumTarget";

describe("prepareFilmMediumTarget", (): void => {
  test("keeps the target at the same raster and replaces it, disposing the old one, at another", (): void => {
    const pass: Pick<IFilmMediumPass, "target"> = { target: null };
    const first: THREE.WebGLRenderTarget = prepareFilmMediumTarget(pass, 8, 6);
    assert.equal(first.textures.length, 2);
    let disposed: number = 0;
    first.addEventListener("dispose", (): void => {
      ++disposed;
    });
    assert.equal(prepareFilmMediumTarget(pass, 8, 6), first);
    assert.equal(disposed, 0);
    const rasters: [width: number, height: number][] = [
      [8, 7],
      [9, 6],
    ];
    let before: THREE.WebGLRenderTarget = first;
    for (const [width, height] of rasters) {
      const next: THREE.WebGLRenderTarget = prepareFilmMediumTarget(pass, width, height);
      assert.notEqual(next, before);
      assert.deepEqual([pass.target, next.width, next.height], [next, width, height]);
      before = next;
    }
    assert.equal(disposed, 1);
  });
});
