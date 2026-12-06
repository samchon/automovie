import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { stillPlacedAtPath } from "./stillPlacedAtPath";

test("an object in the scene is still placed when its path is unchanged", () => {
  const scene: THREE.Scene = new THREE.Scene();
  const actor: THREE.Group = new THREE.Group();
  actor.name = "hero";
  const hand: THREE.Mesh = new THREE.Mesh();
  hand.name = "hand";
  scene.add(actor);
  actor.add(hand);
  assert.equal(stillPlacedAtPath(scene, hand, "hero/hand"), true);
  assert.equal(stillPlacedAtPath(scene, hand, "villain/hand"), false);
});

test("an object removed from the scene is no longer placed", () => {
  const scene: THREE.Scene = new THREE.Scene();
  const hand: THREE.Mesh = new THREE.Mesh();
  hand.name = "hand";
  assert.equal(stillPlacedAtPath(scene, hand, "hand"), false);
});
