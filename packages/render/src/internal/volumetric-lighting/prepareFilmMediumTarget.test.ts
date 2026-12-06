import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IFilmMediumPass } from "./IFilmMediumPass";
import { prepareFilmMediumTarget } from "./prepareFilmMediumTarget";

describe("prepareFilmMediumTarget", (): void => {
  test("makes a nearest-filtered half-float RGBA target without depth or mipmaps", (): void => {
    const pass: Pick<IFilmMediumPass, "target"> = { target: null };
    const target: THREE.WebGLRenderTarget = prepareFilmMediumTarget(pass, 8, 6);
    assert.equal(pass.target, target);
    assert.deepEqual([target.width, target.height], [8, 6]);
    assert.equal(target.texture.type, THREE.HalfFloatType);
    assert.equal(target.texture.format, THREE.RGBAFormat);
    assert.equal(target.texture.minFilter, THREE.NearestFilter);
    assert.equal(target.texture.magFilter, THREE.NearestFilter);
    assert.equal(target.texture.generateMipmaps, false);
    assert.equal(target.depthBuffer, false);
  });

  test("keeps the target at the same raster and replaces it, disposing the old one, at another", (): void => {
    const pass: Pick<IFilmMediumPass, "target"> = { target: null };
    const first: THREE.WebGLRenderTarget = prepareFilmMediumTarget(pass, 8, 6);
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
