import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { IFilmIndirectTargets } from "./IFilmIndirectTargets";
import { prepareFilmIndirectTargets } from "./prepareFilmIndirectTargets";

describe("prepareFilmIndirectTargets", (): void => {
  test("makes three nearest half-float targets at the raster, depth only on the normal target", (): void => {
    const stage: { targets: IFilmIndirectTargets | null } = { targets: null };
    const targets: IFilmIndirectTargets = prepareFilmIndirectTargets(stage, 32, 16);
    assert.equal(stage.targets, targets);
    assert.deepEqual([targets.width, targets.height], [32, 16]);
    for (const target of [targets.normal, targets.raw, targets.visibility]) {
      assert.deepEqual([target.width, target.height], [32, 16]);
      assert.deepEqual(
        [target.texture.type, target.texture.minFilter, target.texture.magFilter, target.texture.generateMipmaps],
        [THREE.HalfFloatType, THREE.NearestFilter, THREE.NearestFilter, false],
      );
    }
    assert.ok(targets.normal.depthTexture instanceof THREE.DepthTexture);
    assert.deepEqual([targets.normal.depthBuffer, targets.raw.depthBuffer, targets.visibility.depthBuffer], [true, false, false]);
    assert.deepEqual([targets.raw.depthTexture, targets.visibility.depthTexture], [null, null]);
  });

  test("searches once for each output pixel, also for a raster that ends within a block", (): void => {
    const stage: { targets: IFilmIndirectTargets | null } = { targets: null };
    const targets: IFilmIndirectTargets = prepareFilmIndirectTargets(stage, 33, 16, 2);
    assert.deepEqual([targets.raw.width, targets.raw.height], [17, 8]);
    assert.deepEqual([targets.normal.width, targets.visibility.width], [33, 33]);
    assert.equal(prepareFilmIndirectTargets(stage, 33, 16, 2), targets);
    assert.equal(prepareFilmIndirectTargets(stage, 33, 16).raw.width, 33);
  });

  test("keeps the targets at the same raster and replaces them, releasing the old ones, at another", (): void => {
    const stage: { targets: IFilmIndirectTargets | null } = { targets: null };
    const first: IFilmIndirectTargets = prepareFilmIndirectTargets(stage, 8, 8);
    assert.equal(prepareFilmIndirectTargets(stage, 8, 8), first);
    const released: string[] = [];
    first.normal.addEventListener("dispose", (): void => void released.push("normal"));
    first.raw.addEventListener("dispose", (): void => void released.push("raw"));
    first.visibility.addEventListener("dispose", (): void => void released.push("visibility"));
    const second: IFilmIndirectTargets = prepareFilmIndirectTargets(stage, 8, 4);
    assert.notEqual(second, first);
    assert.deepEqual(released, ["normal", "raw", "visibility"]);
    assert.deepEqual([second.width, second.height], [8, 4]);
  });
});
