import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureInspectionBounds } from "./measureInspectionBounds";

describe("measureInspectionBounds", (): void => {
  test("bounds a posed mesh in world space", (): void => {
    const root: THREE.Group = new THREE.Group();
    root.position.y = 1;
    const cube: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
    cube.position.set(3, 0, 0);
    cube.scale.y = 2;
    root.add(cube);
    assert.deepEqual(measureInspectionBounds(root), {
      min: { x: 2.5, y: 0, z: -0.5 },
      max: { x: 3.5, y: 2, z: 0.5 },
    });
  });

  test("includes points and lines and skips hidden, layerless and sprite objects", (): void => {
    const positions = (values: number[]): THREE.BufferGeometry =>
      new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(values), 3));
    const points: THREE.Points = new THREE.Points(positions([0, 0, 0, 1, 2, 3]));
    points.position.x = 10;
    const line: THREE.Line = new THREE.Line(positions([10, -1, 0, 10, 0, 0]));
    const hidden: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry());
    hidden.position.x = 100;
    hidden.visible = false;
    const layerless: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry());
    layerless.position.x = -100;
    layerless.layers.disableAll();
    const sprite: THREE.Sprite = new THREE.Sprite();
    sprite.position.x = 50;
    const group: THREE.Group = new THREE.Group();
    group.add(points, line, hidden, layerless, sprite);
    assert.deepEqual(measureInspectionBounds(group), {
      min: { x: 10, y: -1, z: 0 },
      max: { x: 11, y: 2, z: 3 },
    });
    assert.equal(measureInspectionBounds(new THREE.Group()), null);
  });

  test("places an instanced mesh's posed box at every instance", (): void => {
    const batch: THREE.InstancedMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(2, 2, 2),
      new THREE.MeshBasicMaterial(),
      2,
    );
    batch.setMatrixAt(0, new THREE.Matrix4().makeTranslation(-5, 0, 0));
    // A quarter turn about y keeps the cube's box; the corners still bound it.
    batch.setMatrixAt(1, new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(5, 1, 0));
    const bounds = measureInspectionBounds(batch);
    assert.ok(bounds !== null);
    assert.deepEqual([bounds.min.x, bounds.min.y, bounds.max.x, bounds.max.y], [-6, -1, 6, 2]);
    assert.ok(Math.abs(bounds.max.z - 1) <= 1e-15 && Math.abs(bounds.min.z + 1) <= 1e-15);
  });
});
