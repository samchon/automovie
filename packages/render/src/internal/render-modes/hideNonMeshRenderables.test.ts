import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { hideNonMeshRenderables } from "./hideNonMeshRenderables";
import { isNonMeshRenderable } from "./isNonMeshRenderable";

test("knows lines, points and sprites as non-mesh renderables", () => {
  assert.equal(isNonMeshRenderable(new THREE.LineSegments()), true);
  assert.equal(isNonMeshRenderable(new THREE.Line()), true);
  assert.equal(isNonMeshRenderable(new THREE.Points()), true);
  assert.equal(isNonMeshRenderable(new THREE.Sprite()), true);
  assert.equal(isNonMeshRenderable(new THREE.Mesh()), false);
  assert.equal(isNonMeshRenderable(new THREE.Group()), false);
});

test("hides only visible non-mesh renderables and restores exactly those", () => {
  const scene: THREE.Scene = new THREE.Scene();
  const grid: THREE.GridHelper = new THREE.GridHelper();
  const points: THREE.Points = new THREE.Points();
  const off: THREE.Line = new THREE.Line();
  off.visible = false;
  const mesh: THREE.Mesh = new THREE.Mesh();
  scene.add(grid, points, off, mesh);
  const restore: () => void = hideNonMeshRenderables(scene);
  assert.deepEqual(
    [grid.visible, points.visible, off.visible, mesh.visible],
    [false, false, false, true],
  );
  restore();
  assert.deepEqual(
    [grid.visible, points.visible, off.visible, mesh.visible],
    [true, true, false, true],
  );
});
