import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { readTextRasterEdge } from "./readTextRasterEdge";

test("follows the size of the text in the picture up to what the device holds", (): void => {
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(90, 1, 0.1, 1000);
  camera.updateMatrixWorld();
  const corners: THREE.Vector3[] = [[-1, -0.5], [1, -0.5], [1, 0.5], [-1, 0.5]]
    .map(([x, y]: number[]): THREE.Vector3 => new THREE.Vector3(x, y, 0));
  const edge = (distance: number, limit: number = 16384, size: number = 1000): number =>
    readTextRasterEdge(corners, new THREE.Matrix4().makeTranslation(0, 0, -distance), camera, { width: size, height: size }, limit);
  // 2 m at 2 m fill half of a picture 4 m wide: 500 of 1000 pixels.
  assert.equal(edge(2), 512);
  assert.equal(edge(1), 1024);
  assert.equal(edge(100), 64);
  // A text that fills the frame at 2160 lines gets more than its pixels.
  assert.ok(edge(1, 16384, 2160) >= 2160);
  assert.equal(edge(0.1), 4096);
  assert.equal(edge(0.1, 3000), 2048);
  // One that passes the camera has no size, and takes the most.
  assert.equal(edge(-1), 4096);
});
