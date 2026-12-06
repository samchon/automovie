import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { checked } from "./checked";
import { drawable } from "./drawable";
import { nodeOf } from "./nodeOf";
import { witness } from "./witness";

test("names the scene's direct child that holds an object", () => {
  const scene: THREE.Scene = new THREE.Scene();
  const actor: THREE.Group = new THREE.Group();
  actor.name = "hero";
  const hand: THREE.Object3D = new THREE.Object3D();
  hand.name = "hand";
  scene.add(actor);
  actor.add(hand);
  assert.equal(nodeOf(scene, hand), "hero");
  assert.equal(nodeOf(scene, actor), "hero");
});

test("an affine matrix draws, and a camera's must also be invertible", () => {
  assert.equal(drawable(new THREE.Matrix4(), false), true);
  const flat: THREE.Matrix4 = new THREE.Matrix4().makeScale(1, 0, 1);
  assert.equal(drawable(flat, false), true);
  assert.equal(drawable(flat, true), false);
  const projective: THREE.Matrix4 = new THREE.Matrix4();
  projective.elements[3] = 0.5;
  assert.equal(drawable(projective, false), false);
});

test("reports a checked obligation and a witness with a plain point", () => {
  assert.deepEqual(checked([]), { success: true, violations: [], witness: {} });
  assert.deepEqual(witness(new THREE.Vector3(1, -2, 0.5), 0.01), {
    success: true,
    type: "witness",
    point: { x: 1, y: -2, z: 0.5 },
    separation: 0.01,
  });
});
