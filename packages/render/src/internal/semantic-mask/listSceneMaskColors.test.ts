import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { applyMaskMode } from "../render-modes/applyMaskMode";
import { listSceneMaskColors } from "./listSceneMaskColors";
import { readSceneMaskColors } from "./readSceneMaskColors";

function box(name: string): THREE.Mesh {
  const mesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  mesh.name = name;
  return mesh;
}

test("lists each drawn child with the colour that the mask paints it in", (): void => {
  const scene: THREE.Scene = new THREE.Scene();
  const meshes: THREE.Mesh[] = ["chair", "chair", "lamp"].map(box);
  scene.add(new THREE.PointLight(), ...meshes);
  const listed: ReturnType<typeof listSceneMaskColors> = listSceneMaskColors(scene);
  assert.deepEqual(listed.map(({ address }): string => address), ["chair", "chair#1", "lamp"]);
  const { restore } = applyMaskMode(scene);
  assert.deepEqual(
    listed.map(({ color }): string => color),
    meshes.map((mesh: THREE.Mesh): string =>
      `#${(mesh.material as THREE.MeshBasicMaterial).color.getHexString().toUpperCase()}`),
  );
  restore();
  // The colours are chosen again only for another list of children.
  const { colors } = readSceneMaskColors(scene);
  assert.equal(readSceneMaskColors(scene).colors, colors);
  scene.add(box("table"));
  const more: ReturnType<typeof readSceneMaskColors> = readSceneMaskColors(scene);
  assert.notEqual(more.colors, colors);
  assert.ok(more.colors.has("table"));
});
