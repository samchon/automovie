import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IFilmSampleSum } from "./IFilmSampleSum";
import { prepareFilmSampleSumTargets } from "./prepareFilmSampleSumTargets";

describe("prepareFilmSampleSumTargets", (): void => {
  test("makes two distinct nearest-filtered, edge-clamped float RGBA targets without depth", (): void => {
    const sum: Pick<IFilmSampleSum, "sums"> = { sums: null };
    const [a, b] = prepareFilmSampleSumTargets(sum, 6, 3);
    assert.notEqual(a, b);
    assert.deepEqual(sum.sums, [a, b]);
    for (const target of [a, b]) {
      assert.deepEqual([target.width, target.height], [6, 3]);
      assert.equal(target.texture.type, THREE.FloatType);
      assert.equal(target.texture.format, THREE.RGBAFormat);
      assert.equal(target.texture.minFilter, THREE.NearestFilter);
      assert.equal(target.texture.magFilter, THREE.NearestFilter);
      assert.equal(target.texture.wrapS, THREE.ClampToEdgeWrapping);
      assert.equal(target.texture.wrapT, THREE.ClampToEdgeWrapping);
      assert.equal(target.texture.generateMipmaps, false);
      assert.equal(target.depthBuffer, false);
    }
  });

  test("keeps the pair at the same raster and releases it for another", (): void => {
    const sum: Pick<IFilmSampleSum, "sums"> = { sums: null };
    const pair = prepareFilmSampleSumTargets(sum, 6, 3);
    let disposed: number = 0;
    for (const target of pair)
      target.addEventListener("dispose", (): void => {
        ++disposed;
      });
    assert.equal(prepareFilmSampleSumTargets(sum, 6, 3), pair);
    assert.equal(disposed, 0);
    const next = prepareFilmSampleSumTargets(sum, 6, 4);
    assert.notEqual(next, pair);
    assert.equal(disposed, 2);
    assert.notEqual(prepareFilmSampleSumTargets(sum, 7, 4), next);
  });
});
