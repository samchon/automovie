import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { DualQuaternionSkeleton } from "./DualQuaternionSkeleton";
import { PosedSkinnedMesh } from "./PosedSkinnedMesh";

/** Two points `size` apart, which every joint of a skeleton moves alike. */
function pair(size: number, method: PosedSkinnedMesh["method"], joints: number): PosedSkinnedMesh {
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  const weights: number[] = [0, 1, 2, 3].map((i: number): number => (i < joints ? 1 / joints : 0));
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([size / 2, 0, 0, -size / 2, 0, 0], 3));
  geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute([0, 1, 2, 3, 0, 1, 2, 3], 4));
  geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute([...weights, ...weights], 4));
  return new PosedSkinnedMesh(geometry, new THREE.MeshBasicMaterial(), method);
}

describe("roundSkinPose", (): void => {
  test("leaves the picture undecided where only the shader's rounding gives a joint its side", (): void => {
    for (const stated of [false, true]) {
      const mesh: PosedSkinnedMesh = pair(2, "dual-quaternion", 2);
      const [hips, still, turn]: [THREE.Bone, THREE.Bone, THREE.Bone] = [new THREE.Bone(), new THREE.Bone(), new THREE.Bone()];
      const group: THREE.Group = new THREE.Group();
      group.add(mesh, hips.add(still, turn));
      group.updateMatrixWorld(true);
      mesh.bind(stated ? new DualQuaternionSkeleton([still, turn]) : new THREE.Skeleton([still, turn]));
      for (const [half, decided] of [[Math.PI / 2 - 0.01, true], [Math.PI / 2, stated]] as const) {
        turn.quaternion.set(0, 0, AutoMovieGeometryMath.sin(half), AutoMovieGeometryMath.cos(half));
        group.updateMatrixWorld(true);
        // The mean of the two rotations stays 0.7 long, so nothing cancels.
        assert.equal(mesh.decides("picture"), decided, `${stated} ${half}`);
        assert.equal(mesh.decides("body"), true);
      }
    }
  });

  test("judges a small piece by the size of the body whose bones it hangs on", (): void => {
    for (const height of [0, 1.7]) {
      const lid: PosedSkinnedMesh = pair(0.02, "linear", 1);
      const [hips, head]: [THREE.Bone, THREE.Bone] = [new THREE.Bone(), new THREE.Bone()];
      head.position.y = height;
      const group: THREE.Group = new THREE.Group();
      group.add(lid, hips.add(head));
      group.updateMatrixWorld(true);
      lid.bind(new THREE.Skeleton([head]));
      assert.equal(lid.decides("picture"), true);
      group.position.x = 128;
      group.updateMatrixWorld(true);
      // About 0.5 mm, above 1/350 of the 2 cm of the piece and below that of 1.7 m.
      assert.ok(lid.tolerance() > 0.02 / 350 && lid.tolerance() < 1.7 / 350);
      assert.equal(lid.decides("picture"), height > 0);
    }
  });

  test("keeps the rounding of the shader out of the error of the body", (): void => {
    const mesh: PosedSkinnedMesh = pair(2, "linear", 1);
    const bone: THREE.Bone = new THREE.Bone();
    mesh.add(bone);
    mesh.updateMatrixWorld(true);
    mesh.bind(new THREE.Skeleton([bone]));
    // The cache stores a place 1 m away within 2^-24 m.
    const stored: number = 1 / 16777216;
    for (const metres of [0, 1024]) {
      mesh.position.x = metres;
      mesh.updateMatrixWorld(true);
      const error: number = mesh.tolerance("body");
      assert.ok(error >= stored && error < 1.01 * stored, `${error}`);
      assert.ok(mesh.tolerance() > error);
    }
  });
});
