import type { IAutoMovieSubjectBox } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readCollisionWorldBox } from "./readCollisionWorldBox";

describe("readCollisionWorldBox", (): void => {
  test("translates and scales a local box into a plain world box", (): void => {
    const local: THREE.Box3 = new THREE.Box3(new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 2, 1));
    const matrix: THREE.Matrix4 = new THREE.Matrix4().compose(
      new THREE.Vector3(10, 0, 0),
      new THREE.Quaternion(),
      new THREE.Vector3(2, 1, 1),
    );
    assert.deepEqual(readCollisionWorldBox(local, matrix), {
      min: { x: 8, y: 0, z: -1 },
      max: { x: 12, y: 2, z: 1 },
    });
  });

  test("encloses all eight turned corners and leaves the local box unchanged", (): void => {
    const local: THREE.Box3 = new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(2, 1, 1));
    const quarter: THREE.Matrix4 = new THREE.Matrix4().makeRotationY(Math.PI / 4);
    const box: IAutoMovieSubjectBox = readCollisionWorldBox(local, quarter);
    // The (2, 0, 0) and (0, 0, 1) corners swing to x = sqrt(2) and x = sqrt(2) / 2; (2, 0, 1) reaches 3 sqrt(2) / 2.
    assert.ok(Math.abs(box.max.x - (3 * Math.SQRT2) / 2) < 1e-12);
    assert.ok(Math.abs(box.min.z - -Math.SQRT2) < 1e-12);
    assert.deepEqual([box.min.y, box.max.y], [0, 1]);
    assert.deepEqual(local.max.toArray(), [2, 1, 1]);
  });
});
