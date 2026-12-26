import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { DUAL_QUATERNION_DEFORMATION } from "../skeletal-pose/DUAL_QUATERNION_DEFORMATION";
import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import { applyDualQuaternionSkinning } from "../skeletal-pose/applyDualQuaternionSkinning";
import { bindVertexDeformations } from "../vertex-deformation/bindVertexDeformations";
import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import { explainUnreadMesh } from "./explainUnreadMesh";

function explain(material: THREE.Material | THREE.Material[]): string | undefined {
  return explainUnreadMesh(new THREE.Mesh(new THREE.BoxGeometry(), material));
}

test("reads a mesh whatever shades it", (): void => {
  const hooked: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
  hooked.onBeforeRender = (): void => {};
  for (const material of [
    new THREE.MeshToonMaterial(),
    new THREE.MeshNormalMaterial(),
    new THREE.MeshPhysicalMaterial({ transmission: 1, side: THREE.DoubleSide }),
    new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.25 }),
    new THREE.MeshStandardMaterial({ alphaTest: 0.5 }),
    hooked,
    [new THREE.MeshBasicMaterial(), new THREE.MeshLambertMaterial()],
  ])
    assert.equal(explain(material), undefined);
});

test("names what makes the drawn surface another one than the triangles", (): void => {
  const map: THREE.Texture = new THREE.Texture();
  const hooked: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
  hooked.onBeforeCompile = (): void => {};
  const clipped: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
  clipped.clippingPlanes = [new THREE.Plane()];
  const cases: readonly (readonly [string, THREE.Material | THREE.Material[]])[] = [
    ["no-material", []],
    ["invisible-surface", new THREE.MeshBasicMaterial({ visible: false })],
    ["invisible-surface", new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 })],
    ["invisible-surface", new THREE.MeshBasicMaterial({ alphaTest: 0.5, opacity: 0.25 })],
    ["custom-vertex-program", new THREE.ShaderMaterial()],
    ["custom-vertex-program", hooked],
    ["wireframe", new THREE.MeshBasicMaterial({ wireframe: true })],
    ["displacement-map", new THREE.MeshStandardMaterial({ displacementMap: map })],
    ["cut-out-surface", new THREE.MeshStandardMaterial({ alphaTest: 0.5, map })],
    ["cut-out-surface", new THREE.MeshStandardMaterial({ transparent: true, alphaMap: map })],
    ["clipped-surface", clipped],
    ["inner-surface", new THREE.MeshStandardMaterial({ side: THREE.BackSide })],
    ["wireframe", [new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial({ wireframe: true })]],
  ];
  for (const [reason, material] of cases) assert.equal(explain(material), reason);
});

test("does not read a mesh that something bends on the GPU", (): void => {
  const mesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  const bend: IVertexDeformation = { install: (): void => {}, bounded: true };
  bindVertexDeformations(mesh, [bend]);
  assert.equal(explainUnreadMesh(mesh), "gpu-deformation");
  assert.equal(explainUnreadMesh(mesh, 1), undefined);
});

test("checks the skin shader again after a material swap", (): void => {
  const patched: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
  const plain: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
  applyDualQuaternionSkinning(patched);
  const skin: PosedSkinnedMesh = new PosedSkinnedMesh(
    new THREE.BufferGeometry(), patched, "dual-quaternion",
  );
  bindVertexDeformations(skin, [DUAL_QUATERNION_DEFORMATION]);
  try {
    assert.equal(explainUnreadMesh(skin), undefined);
    skin.material = plain;
    assert.equal(explainUnreadMesh(skin), "gpu-deformation");
    skin.material = [patched, plain];
    assert.equal(explainUnreadMesh(skin), "gpu-deformation");
    skin.material = patched;
    assert.equal(explainUnreadMesh(skin), undefined);
  } finally {
    skin.geometry.dispose();
    patched.dispose();
    plain.dispose();
  }
});
