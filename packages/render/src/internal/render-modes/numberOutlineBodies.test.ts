import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import { applyRenderMode } from "./applyRenderMode";

test("numbers every body, its instances and its batched objects apart and a morph region as its part", (): void => {
  const scene: THREE.Scene = new THREE.Scene();
  const geometry: THREE.BoxGeometry = new THREE.BoxGeometry();
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  const crowd: THREE.InstancedMesh = new THREE.InstancedMesh(geometry, material, 4);
  crowd.count = 2;
  const batch: THREE.BatchedMesh = new THREE.BatchedMesh(3, 24, 36, material);
  const part: PosedSkinnedMesh = new PosedSkinnedMesh(geometry, material);
  const region: PosedSkinnedMesh = new PosedSkinnedMesh(geometry, material);
  region.userData.automovieMorphRegion = true;
  part.add(region);
  const last: THREE.Mesh = new THREE.Mesh(geometry, [material, material]);
  const meshes: readonly THREE.Mesh[] = [crowd, batch, part, region, last];
  scene.add(crowd, batch, part, last);
  const handle: ReturnType<typeof applyRenderMode> = applyRenderMode(scene, "outline");
  assert.equal(handle.update, undefined);
  assert.deepEqual(
    meshes.map((mesh: THREE.Mesh): unknown =>
      [mesh.material].flat().map((one: THREE.Material): unknown => (one as THREE.ShaderMaterial).uniforms.uBody!.value)),
    // Four places for the instances, though two are drawn, and three for the batch.
    [[1], [5], [8], [8], [9, 9]],
  );
  handle.restore();
  assert.deepEqual(scene.children, [crowd, batch, part, last]);
  assert.equal(crowd.material, material);
  crowd.dispose();
  batch.dispose();
  geometry.dispose();
  material.dispose();
});
