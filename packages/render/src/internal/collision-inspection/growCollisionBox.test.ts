import type { IAutoMovieSubjectBox } from "@automovie/interface";
import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { collisionMeshBox } from "./collisionMeshBox";
import { growCollisionBox } from "./growCollisionBox";

test("grows a box by one millimetre of touch on every side", () => {
  const grown: IAutoMovieSubjectBox = growCollisionBox({
    min: { x: 0, y: -1, z: 2 },
    max: { x: 1, y: 0, z: 3 },
  });
  const actual: number[] = [grown.min.x, grown.min.y, grown.min.z, grown.max.x, grown.max.y, grown.max.z];
  const expected: number[] = [-0.001, -1.001, 1.999, 1.001, 0.001, 3.001];
  actual.forEach((value: number, i: number): void =>
    assert.ok(Math.abs(value - (expected[i] ?? NaN)) < 1e-12, `${value} is not ${expected[i]}`),
  );
});

test("reads a plain mesh's geometry bounds, computing them once", () => {
  const geometry: THREE.BoxGeometry = new THREE.BoxGeometry(2, 4, 6);
  const mesh: THREE.Mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial());
  const box: THREE.Box3 | null = collisionMeshBox(mesh);
  assert.deepEqual(box?.min.toArray(), [-1, -2, -3]);
  assert.deepEqual(box?.max.toArray(), [1, 2, 3]);
  assert.equal(collisionMeshBox(mesh), box);
});
