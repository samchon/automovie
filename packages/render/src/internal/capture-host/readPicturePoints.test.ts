import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { AutoMovieRenderCapture } from "../../capture/AutoMovieRenderCapture";
import { readPicturePoints } from "./readPicturePoints";

void test("reads boxes and copies in parts of the picture's height and holds what is outside at its edge", (): void => {
  // Half the picture's height is 1 m at 1 m, so one metre at 10 m is 0.05 of it.
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(90, 2, 0.1, 100);
  const scene: THREE.Scene = new THREE.Scene();
  const point: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(0, 0, 0));
  point.position.set(1, -2, -10);
  const copies: THREE.InstancedMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), undefined, 2);
  copies.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, 4, -10));
  copies.setMatrixAt(1, new THREE.Matrix4().makeTranslation(500, 0, -10));
  const behind: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(0, 0, 0));
  behind.position.set(-1, 0, 10);
  const hidden: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry());
  hidden.visible = false;
  scene.add(point, copies, behind, hidden);
  scene.updateMatrixWorld();
  const read: AutoMovieRenderCapture.IPicturePoints = readPicturePoints(scene, camera, 2);
  function near(id: string, index: number, x: number, y: number): void {
    const [a, b] = read.get(id)![index]!;
    assert.ok(Math.abs(a - x) < 1e-9 && Math.abs(b - y) < 1e-9, `${a} ${b}`);
  }
  near(point.uuid, 7, 0.05, -0.1);
  near(copies.uuid, 0, 0, 0.2);
  near(copies.uuid, 1, 1, 0);
  near(behind.uuid, 0, -1, 0);
  assert.equal(read.has(hidden.uuid), false);
});
