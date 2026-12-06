import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IFilmSampleSum } from "./IFilmSampleSum";
import { releaseFilmSampleSumTargets } from "./releaseFilmSampleSumTargets";

describe("releaseFilmSampleSumTargets", (): void => {
  test("disposes both targets and forgets them", (): void => {
    const pair: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget] = [new THREE.WebGLRenderTarget(1, 1), new THREE.WebGLRenderTarget(1, 1)];
    const disposed: THREE.WebGLRenderTarget[] = [];
    for (const target of pair)
      target.addEventListener("dispose", (): void => {
        disposed.push(target);
      });
    const sum: Pick<IFilmSampleSum, "sums"> = { sums: pair };
    releaseFilmSampleSumTargets(sum);
    assert.deepEqual(disposed, pair);
    assert.equal(sum.sums, null);
  });

  test("does nothing when no targets are held", (): void => {
    const sum: Pick<IFilmSampleSum, "sums"> = { sums: null };
    releaseFilmSampleSumTargets(sum);
    assert.equal(sum.sums, null);
  });
});
