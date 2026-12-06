import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isDisplayed } from "./isDisplayed";

test("displays an object whose every ancestor up to the scene is visible", () => {
  const scene: THREE.Scene = new THREE.Scene();
  const group: THREE.Group = new THREE.Group();
  const mesh: THREE.Mesh = new THREE.Mesh();
  scene.add(group);
  group.add(mesh);
  assert.equal(isDisplayed(scene, mesh), true);
  group.visible = false;
  assert.equal(isDisplayed(scene, mesh), false);
});

test("does not display an object outside the scene or a hidden scene", () => {
  const scene: THREE.Scene = new THREE.Scene();
  assert.equal(isDisplayed(scene, new THREE.Mesh()), false);
  const mesh: THREE.Mesh = new THREE.Mesh();
  scene.add(mesh);
  scene.visible = false;
  assert.equal(isDisplayed(scene, mesh), false);
});
