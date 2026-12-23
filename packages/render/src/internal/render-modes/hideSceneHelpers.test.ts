import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { hideSceneHelpers } from "./hideSceneHelpers";
import { markSceneHelper } from "./markSceneHelper";

test("hides the marked drawn objects alone and shows exactly those again", (): void => {
  const scene: THREE.Scene = new THREE.Scene();
  const grid: THREE.GridHelper = new THREE.GridHelper();
  const off: THREE.Line = new THREE.Line();
  off.visible = false;
  const marks: THREE.Group = new THREE.Group();
  const stroke: THREE.Mesh = new THREE.Mesh();
  const mesh: THREE.Mesh = new THREE.Mesh();
  marks.add(stroke);
  scene.add(grid, off, marks, mesh);
  for (const helper of [grid, off, marks]) markSceneHelper(helper);
  const all: readonly THREE.Object3D[] = [grid, off, marks, stroke, mesh];
  function shown(): boolean[] {
    return all.map((object: THREE.Object3D): boolean => object.visible);
  }

  const restore: () => void = hideSceneHelpers(scene);
  assert.deepEqual(shown(), [false, false, true, false, true]);
  restore();
  assert.deepEqual(shown(), [true, false, true, true, true]);
});

test("refuses by name what no guide pass can draw, before it hides anything", (): void => {
  for (const object of [new THREE.Points(), new THREE.Line(), new THREE.Sprite()]) {
    const scene: THREE.Scene = new THREE.Scene();
    const grid: THREE.GridHelper = new THREE.GridHelper();
    markSceneHelper(grid);
    const group: THREE.Group = new THREE.Group();
    object.name = "sparks";
    group.add(object);
    scene.add(grid, group);
    assert.throws((): void => void hideSceneHelpers(scene), /"sparks"/);
    assert.equal(grid.visible, true);
    group.visible = false;
    hideSceneHelpers(scene)();
  }
});
