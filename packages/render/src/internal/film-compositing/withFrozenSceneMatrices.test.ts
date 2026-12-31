import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { withFrozenSceneMatrices } from "./withFrozenSceneMatrices";

test("withFrozenSceneMatrices updates once across nested multi-pass renders and restores on throw", (): void => {
  const scene: THREE.Scene = new THREE.Scene();
  const node: THREE.Group = new THREE.Group();
  node.position.set(1, 2, 3);
  scene.add(node);

  let updateCalls: number = 0;
  const orig = scene.updateMatrixWorld.bind(scene);
  scene.updateMatrixWorld = (force?: boolean): void => {
    ++updateCalls;
    orig(force);
  };

  const observedFlags: boolean[] = [];
  withFrozenSceneMatrices(scene, (): void => {
    observedFlags.push(scene.matrixWorldAutoUpdate);
    // Nested multi-pass call must not trigger a second scene.updateMatrixWorld().
    withFrozenSceneMatrices(scene, (): void => {
      observedFlags.push(scene.matrixWorldAutoUpdate);
    });
  });

  assert.equal(updateCalls, 1);
  assert.deepEqual(observedFlags, [false, false]);
  assert.equal(scene.matrixWorldAutoUpdate, true);
  assert.deepEqual(node.matrixWorld.elements.slice(12, 15), [1, 2, 3]);

  // Restores matrixWorldAutoUpdate even when a pass throws.
  assert.throws((): void => {
    withFrozenSceneMatrices(scene, (): void => {
      assert.equal(scene.matrixWorldAutoUpdate, false);
      throw new Error("pass failure");
    });
  }, /pass failure/);
  assert.equal(scene.matrixWorldAutoUpdate, true);
});
