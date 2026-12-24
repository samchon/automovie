import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { applyTargetWeights } from "./applyTargetWeights";

test("weighs the targets of any model by name, rests the others and leaves the driven ones", (): void => {
  const mesh: THREE.Mesh = new THREE.Mesh();
  mesh.morphTargetDictionary = { bark: 0, visor: 1, bend: 2 };
  mesh.morphTargetInfluences = [0, 0.7, 0.4];
  mesh.userData.automovieMorphTargetDrivers = [{ name: "bend" }];
  const skinned: THREE.SkinnedMesh = new THREE.SkinnedMesh();
  skinned.boundingSphere = new THREE.Sphere();
  const root: THREE.Group = new THREE.Group().add(mesh, skinned);
  applyTargetWeights(root, new Map([["bark", 0.5], ["bend", 1], ["absent", 1]]));
  assert.deepEqual(mesh.morphTargetInfluences, [0.5, 0, 0.4]);
  assert.equal(skinned.boundingSphere, null);
});
