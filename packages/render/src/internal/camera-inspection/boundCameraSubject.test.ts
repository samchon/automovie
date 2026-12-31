import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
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
    class CountedBoxGeometry extends THREE.BoxGeometry {
      public computed: number = 0;
      public override computeBoundingBox(): void {
        ++this.computed;
        super.computeBoundingBox();
      }
    }
    const geometry: CountedBoxGeometry = new CountedBoxGeometry(2, 2, 2);
    const mesh: THREE.Mesh = new THREE.Mesh(geometry);
    mesh.updateMatrixWorld();
    boundCameraSubject([mesh]);
    boundCameraSubject([mesh]);
    assert.equal(geometry.computed, 1);
  });

  test("re-reads an owned skin's posed extent on every call", (): void => {
    // Two vertices at x = -1 and 1 follow one bone of a skin bound at x = 10,
    // so a bone moved d along x poses them over [d - 1, d + 1] in the mesh
    // frame, away from the geometry's rest box. The posed box grows by the
    // skin's float32 padding, which counts the 10 m to the origin of the world.
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([1, 0, 0, -1, 0, 0], 3),
    );
    geometry.setAttribute(
      "skinIndex",
      new THREE.Uint16BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0], 4),
    );
    geometry.setAttribute(
      "skinWeight",
      new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0], 4),
    );
    const skin: PosedSkinnedMesh = new PosedSkinnedMesh(geometry);
    const bone: THREE.Bone = new THREE.Bone();
    skin.add(bone);
    skin.position.x = 10;
    skin.updateMatrixWorld(true);
    skin.bind(new THREE.Skeleton([bone]));
    for (const d of [1, 2]) {
      bone.position.x = d;
      skin.updateMatrixWorld(true);
      const pad: number = skin.tolerance();
      // In steps of 2^-23 m by hand: 14.5 of the absolute terms sqrt(3) (sqrt(3) (sqrt(3) + 10) + d),
      // 5.5 of the 10 m that only the way back holds, and half a step of the farthest place d + 1. One
      // part in 64 covers the products of errors.
      const steps: number = Math.sqrt(3) * (43.5 + 14.5 * d) + d / 2 + 490.5;
      assert.ok(Math.abs(pad - steps * (65 / 64) * (1 / 8388608)) < 1e-12);
      const box: THREE.Box3 | undefined = boundCameraSubject([skin]);
      assert.deepEqual(box?.min.toArray(), [10 + (d - 1 - pad), -pad, -pad]);
      assert.deepEqual(box?.max.toArray(), [10 + (d + 1 + pad), pad, pad]);
    }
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
