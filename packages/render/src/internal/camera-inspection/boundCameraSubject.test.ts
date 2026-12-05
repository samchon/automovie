import * as THREE from "three";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { boundCameraSubject } from "./boundCameraSubject";

describe("boundCameraSubject", (): void => {
  function cube(size: number, x: number, scale: number = 1): THREE.Mesh {
    const mesh: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(size, size, size),
    );
    mesh.position.x = x;
    mesh.scale.setScalar(scale);
    mesh.updateMatrixWorld();
    return mesh;
  }

  test("unites each rigid mesh's geometry box under its world matrix", (): void => {
    // A 2 m cube at x = 1 spans [0, 2]; a 1 m cube scaled by 2 at x = -4
    // spans [-5, -3] on x and [-1, 1] on y and z.
    const box: THREE.Box3 | undefined = boundCameraSubject([
      cube(2, 1),
      cube(1, -4, 2),
    ]);
    assert.deepEqual(box?.min.toArray(), [-5, -1, -1]);
    assert.deepEqual(box?.max.toArray(), [2, 1, 1]);
  });

  test("computes a rigid geometry box once and reuses the stored one", (): void => {
    const mesh: THREE.Mesh = cube(2, 0);
    let computed: number = 0;
    const compute: () => void = mesh.geometry.computeBoundingBox.bind(
      mesh.geometry,
    );
    mesh.geometry.computeBoundingBox = (): void => {
      ++computed;
      compute();
    };
    boundCameraSubject([mesh]);
    boundCameraSubject([mesh]);
    assert.equal(computed, 1);
  });

  test("re-reads an owned skin's posed extent on every call", (): void => {
    // The skin flag routes to the mesh's own posed box instead of the
    // geometry's rest box, which here is deliberately elsewhere.
    let poses: number = 0;
    const skin: THREE.Mesh = Object.assign(cube(1, 10), {
      isAutoMovieSkinnedMesh: true as const,
      boundingBox: null as THREE.Box3 | null,
      computeBoundingBox(this: { boundingBox: THREE.Box3 | null }): void {
        ++poses;
        this.boundingBox = new THREE.Box3(
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(poses, 1, 1),
        );
      },
    });
    assert.deepEqual(boundCameraSubject([skin])?.max.toArray(), [11, 1, 1]);
    assert.deepEqual(boundCameraSubject([skin])?.max.toArray(), [12, 1, 1]);
    assert.equal(poses, 2);
  });

  test("frames a flat mesh but has no box for an empty contribution or list", (): void => {
    const plane: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    plane.updateMatrixWorld();
    assert.deepEqual(boundCameraSubject([plane])?.min.toArray(), [-1, -1, 0]);
    const empty: THREE.Mesh = new THREE.Mesh(new THREE.BufferGeometry());
    empty.geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(0), 3),
    );
    assert.equal(boundCameraSubject([cube(2, 0), empty]), undefined);
    assert.equal(boundCameraSubject([]), undefined);
  });
});
