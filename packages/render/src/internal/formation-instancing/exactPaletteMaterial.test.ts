import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { explainUnreadInstances } from "../collision-inspection/explainUnreadInstances";
import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import { applyVolumeAttenuation } from "../material-textures/applyVolumeAttenuation";
import { readMaterialShaderPatches } from "../material-textures/readMaterialShaderPatches";
import { compileMaterialShaderSource } from "../test/render/compileMaterialShaderSource";
import { createFormationCycleLiteral } from "../test/render/createFormationCycleLiteral";
import { bindVertexDeformations } from "../vertex-deformation/bindVertexDeformations";
import { FORMATION_CYCLE_PATCH_KEY } from "./FORMATION_CYCLE_PATCH_KEY";
import { exactPaletteMaterial } from "./exactPaletteMaterial";
import { readFormationCycleDeformation } from "./readFormationCycleDeformation";

test("keeps every declared surface of the prototype in a palette clone", (): void => {
  const source: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
  for (const key of ["wear", "sheen"]) addRenderShaderPatch(source, { key, apply: (): void => {} });
  const material: THREE.Material = exactPaletteMaterial(source, true);
  assert.deepEqual(readMaterialShaderPatches(material).map(({ key }): string => key), ["wear", "sheen"]);
  source.dispose();
  material.dispose();
});

test("retains the absorption correction in a palette clone and its formation cycle", (): void => {
  const source: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xff0000, transmission: 1, thickness: 1,
  });
  applyVolumeAttenuation(source, {
    color: { r: 0, g: 0.5, b: 1, a: null, hex: null },
    distance: 1,
  });
  const material: THREE.Material = exactPaletteMaterial(source, true);
  const mesh: THREE.InstancedMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), material, 1);
  const cycle = createFormationCycleLiteral();
  try {
    assert.notEqual(material, source);
    assert.equal(source.color.getHex(), 0xff0000);
    assert.equal(compileMaterialShaderSource(material).fragmentShader,
      compileMaterialShaderSource(source).fragmentShader);
    assert.equal(explainUnreadInstances(mesh, false), undefined);
    assert.notEqual(explainUnreadInstances(mesh, true), undefined);
    addRenderShaderPatch(material, {
      key: FORMATION_CYCLE_PATCH_KEY,
      apply(shader): void { shader.vertexShader = ""; },
    });
    assert.notEqual(explainUnreadInstances(mesh, true), undefined);
    readFormationCycleDeformation(cycle).install(material);
    assert.equal(explainUnreadInstances(mesh, true), undefined);
    assert.notEqual(explainUnreadInstances(mesh, false), undefined);
    // What else moves the vertices is bound to the mesh beside the cycle.
    bindVertexDeformations(mesh, [
      readFormationCycleDeformation(cycle),
      { install: (): void => {}, bounded: false },
    ]);
    assert.notEqual(explainUnreadInstances(mesh, true), undefined);
  } finally {
    cycle.active.texture.dispose();
    mesh.dispose();
    mesh.geometry.dispose();
    source.dispose();
    material.dispose();
  }
});
