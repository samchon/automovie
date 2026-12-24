import assert from "node:assert/strict";
import { test } from "vitest";
import * as THREE from "three";

import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import { applyVolumeAttenuation } from "../material-textures/applyVolumeAttenuation";
import { bindSparseMorphTargets } from "../scene-assembly/bindSparseMorphTargets";
import { buildGeometry } from "../scene-assembly/buildGeometry";
import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import { applySparseMorphMaterial } from "../skeletal-pose/applySparseMorphMaterial";
import { applyWearShading } from "../surface-shaders/applyWearShading";
import { matchesStockDisplayShader } from "./matchesStockDisplayShader";
import { supportsStockDisplayedMaterial } from "./supportsStockDisplayedMaterial";

test("admits absorption without trusting a replacement vertex hook or a reused patch key", (): void => {
  const glass: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial({ transmission: 1 });
  const mesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(), glass);
  try {
    applyVolumeAttenuation(glass, {
      color: { r: 0, g: 0.5, b: 1, a: null, hex: null },
      distance: 1,
    });
    assert.equal(supportsStockDisplayedMaterial(mesh, "collision"), true);
    const key: string = glass.customProgramCacheKey();
    glass.onBeforeCompile = (shader): void => { shader.vertexShader = ""; };
    assert.equal(supportsStockDisplayedMaterial(mesh, "collision"), false);
    addRenderShaderPatch(glass, {
      key,
      apply(shader): void { shader.vertexShader = ""; },
    });
    assert.equal(supportsStockDisplayedMaterial(mesh, "collision"), false);
  } finally {
    mesh.geometry.dispose();
    glass.dispose();
  }
});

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

test("admits unskinned sparse-morphed meshes with the sparse-morph patch and refuses unpatched or worn materials", () => {
  const built = buildGeometry({
    type: "mesh",
    mesh: {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
      normals: null,
      uvs: null,
      indices: [0, 1, 2],
      skin: null,
      targets: [{ name: "lift", indices: [0], positions: [0, 0, 0.25], normals: null }],
    },
  });
  assert.ok(built.success);
  const geo: THREE.BufferGeometry = built.value;
  const plainMat: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
  const patchedMat: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
  const wornMat: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
  applySparseMorphMaterial(patchedMat);
  const worn = applyWearShading(geo, wornMat, {
    seed: 1,
    angle: 30,
    edge: {
      color: { r: 0.9, g: 0.9, b: 0.9, a: null, hex: null },
      roughness: 0.8,
      width: 0.05,
      amount: 0.5,
    },
  });
  try {
    const mesh: THREE.Mesh = new THREE.Mesh(geo, patchedMat);
    bindSparseMorphTargets(mesh);
    assert.equal(matchesStockDisplayShader(mesh, plainMat), false);
    assert.equal(matchesStockDisplayShader(mesh, patchedMat), true);
    assert.equal(matchesStockDisplayShader(mesh, wornMat), false);
    // A static unskinned sibling sharing a sparse-morphed material is admitted too.
    assert.equal(matchesStockDisplayShader(new THREE.Mesh(), patchedMat), true);
  } finally {
    worn.geometry.dispose();
    worn.texture.dispose();
    geo.dispose();
    plainMat.dispose();
    patchedMat.dispose();
    wornMat.dispose();
  }
});
