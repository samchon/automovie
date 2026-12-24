import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { updateWorldPlacement } from "./updateWorldPlacement";

test("places a frozen child under a parent that moved, and a matrix its owner wrote", (): void => {
  const carrier: THREE.Group = new THREE.Group();
  const mount: THREE.Group = new THREE.Group();
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
  const lamp: THREE.Group = new THREE.Group();
  carrier.add(mount);
  mount.add(camera);
  camera.add(lamp);
  for (const node of [mount, camera, lamp]) node.matrixAutoUpdate = false;
  mount.matrix.makeTranslation(0, 1, 0);
  camera.matrix.makeTranslation(0, 0, 4);
  lamp.matrix.makeTranslation(0, 0, 1);
  carrier.updateMatrixWorld(true);

  carrier.position.x = 3;
  updateWorldPlacement(camera);
  assert.deepEqual(camera.matrixWorld.elements.slice(12, 15), [3, 1, 4]);
  assert.deepEqual(camera.matrixWorldInverse.elements.slice(12, 15), [-3, -1, -4]);
  assert.deepEqual(lamp.matrixWorld.elements.slice(12, 15), [0, 1, 5]);

  // Written without the mark that three.js asks for.
  camera.matrix.makeTranslation(0, 0, 6);
  updateWorldPlacement(camera, true);
  assert.deepEqual(camera.matrixWorld.elements.slice(12, 15), [3, 1, 6]);
  assert.deepEqual(lamp.matrixWorld.elements.slice(12, 15), [3, 1, 7]);
});

test("leaves the mark for the children that were not updated", (): void => {
  const root: THREE.Group = new THREE.Group();
  const child: THREE.Group = new THREE.Group();
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
  root.add(child, camera);
  for (const node of [root, child]) node.matrixAutoUpdate = false;
  root.updateMatrixWorld(true);

  root.matrix.makeTranslation(2, 0, 0);
  root.matrixWorldNeedsUpdate = true;
  updateWorldPlacement(camera);
  assert.equal(camera.matrixWorld.elements[12], 2);
  assert.equal(child.matrixWorld.elements[12], 0);
  root.updateMatrixWorld();
  assert.equal(child.matrixWorld.elements[12], 2);
});
