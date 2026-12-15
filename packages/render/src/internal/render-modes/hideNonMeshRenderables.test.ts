import assert from "node:assert/strict";
import { test } from "vitest";
import * as THREE from "three";

import { hideNonMeshRenderables } from "./hideNonMeshRenderables";

test("hides only visible non-mesh renderables and restores exactly those", () => {
  const scene: THREE.Scene = new THREE.Scene();
  const grid: THREE.GridHelper = new THREE.GridHelper();
  const points: THREE.Points = new THREE.Points();
  const off: THREE.Line = new THREE.Line();
  off.visible = false;
  const mesh: THREE.Mesh = new THREE.Mesh();
  const sprite: THREE.Sprite = new THREE.Sprite();
  const group: THREE.Group = new THREE.Group();
  group.add(sprite);
  scene.add(grid, points, off, mesh, group);
  const restore: () => void = hideNonMeshRenderables(scene);
  assert.deepEqual(
    [grid.visible, points.visible, off.visible, mesh.visible, group.visible, sprite.visible],
    [false, false, false, true, true, false],
  );
  restore();
  assert.deepEqual(
    [grid.visible, points.visible, off.visible, mesh.visible, group.visible, sprite.visible],
    [true, true, false, true, true, true],
  );
});
