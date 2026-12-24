import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { IHiddenSceneHelpers } from "./IHiddenSceneHelpers";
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

  const { omitted, restore }: IHiddenSceneHelpers = hideSceneHelpers(scene);
  assert.deepEqual(omitted, []);
  assert.deepEqual(shown(), [false, false, true, false, true]);
  restore();
  assert.deepEqual(shown(), [true, false, true, true, true]);
});

test("leaves out and names what no guide pass can draw", (): void => {
  const scene: THREE.Scene = new THREE.Scene();
  const group: THREE.Group = new THREE.Group();
  const objects: readonly THREE.Object3D[] = [new THREE.Points(), new THREE.Line(), new THREE.Sprite()];
  for (const object of objects) object.name = "sparks";
  group.add(...objects);
  scene.add(group);

  const { omitted, restore }: IHiddenSceneHelpers = hideSceneHelpers(scene);
  assert.deepEqual(omitted, ['Points "sparks"', 'Line "sparks"', 'Sprite "sparks"']);
  assert.ok(objects.every((object: THREE.Object3D): boolean => !object.visible));
  restore();
  assert.ok(objects.every((object: THREE.Object3D): boolean => object.visible));

  // What the beauty picture does not draw either is no loss.
  group.visible = false;
  assert.deepEqual(hideSceneHelpers(scene).omitted, []);
});
