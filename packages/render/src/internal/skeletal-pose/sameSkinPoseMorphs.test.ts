import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ISkinPoseMorph } from "./ISkinPoseMorph";
import { sameSkinPoseMorphs } from "./sameSkinPoseMorphs";

describe("sameSkinPoseMorphs", (): void => {
  test("matches the same count, influences, attributes and versions", (): void => {
    const target: THREE.BufferAttribute = new THREE.Float32BufferAttribute([0, 0, 0], 3);
    const cached: ISkinPoseMorph[] = [{ attribute: target, version: target.version, weight: 0.5 }];
    assert.equal(sameSkinPoseMorphs(cached, [target], [0.5]), true);
  });

  test("refuses another count, influence, attribute or version of a live target", (): void => {
    const target: THREE.BufferAttribute = new THREE.Float32BufferAttribute([0, 0, 0], 3);
    const cached: ISkinPoseMorph[] = [{ attribute: target, version: target.version, weight: 0.5 }];
    assert.equal(sameSkinPoseMorphs(cached, [], []), false);
    assert.equal(sameSkinPoseMorphs(cached, [target], [0.25]), false);
    assert.equal(sameSkinPoseMorphs(cached, [new THREE.Float32BufferAttribute([0, 0, 0], 3)], [0.5]), false);
    target.needsUpdate = true;
    assert.equal(sameSkinPoseMorphs(cached, [target], [0.5]), false);
  });

  test("lets a target at zero influence change freely", (): void => {
    const target: THREE.BufferAttribute = new THREE.Float32BufferAttribute([0, 0, 0], 3);
    const cached: ISkinPoseMorph[] = [{ attribute: target, version: target.version, weight: 0 }];
    target.needsUpdate = true;
    assert.equal(sameSkinPoseMorphs(cached, [new THREE.Float32BufferAttribute([1, 1, 1], 3)], [0]), true);
  });
});
