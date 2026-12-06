import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import { matchesStockDisplayShader } from "./matchesStockDisplayShader";

test("matches a rigid or linear-skinned mesh's material without a compile hook", () => {
  const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
  assert.equal(matchesStockDisplayShader(new THREE.Mesh(), material), true);
  assert.equal(matchesStockDisplayShader(new PosedSkinnedMesh(new THREE.BufferGeometry(), material), material), true);
  const hooked: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
  hooked.onBeforeCompile = (): void => {};
  assert.equal(matchesStockDisplayShader(new THREE.Mesh(), hooked), false);
});

test("refuses a dual-quaternion skin whose material lacks the dual-quaternion patch", () => {
  const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
  const mesh: PosedSkinnedMesh = new PosedSkinnedMesh(new THREE.BufferGeometry(), material, "dual-quaternion");
  assert.equal(matchesStockDisplayShader(mesh, material), false);
});
