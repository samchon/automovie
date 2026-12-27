import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { prepareStagedNodes } from "./prepareStagedNodes";

const HALF: number = Math.SQRT1_2;

/** Unit quaternions of a quarter turn about each axis. */
const ABOUT_X: readonly number[] = [HALF, 0, 0, HALF];
const ABOUT_Y: readonly number[] = [0, HALF, 0, HALF];
const STILL: readonly number[] = [0, 0, 0, 1];

describe("prepareStagedNodes", (): void => {
  test("keeps the place of each node in its link through scaled and fixed nodes between the links", (): void => {
    const object: THREE.Group = new THREE.Group();
    const [mount, arm, spacer, wrist] = Array.from({ length: 4 }, (): THREE.Group => new THREE.Group()) as [THREE.Group, THREE.Group, THREE.Group, THREE.Group];
    // The mount turns X to Y and Y to -X, and doubles what stands in it.
    mount.position.set(0, 1, 0);
    mount.quaternion.set(0, 0, HALF, HALF);
    mount.scale.setScalar(2);
    // At rest the arm stands at (0, 3, 0), the spacer at (-2, 3, 0) and the wrist at (-2, 5, 0).
    arm.position.set(1, 0, 0);
    spacer.position.set(0, 1, 0);
    wrist.position.set(1, 0, 0);
    wrist.updateMatrix();
    wrist.matrixAutoUpdate = false;
    object.add(mount.add(arm.add(spacer.add(wrist))));
    // Each node stands 1 m above the origin of its link.
    const rest: Float64Array = Float64Array.of(0, 0, 0, ...STILL, 0, 2, 0, ...STILL, -2, 4, 0, ...STILL);
    const write = prepareStagedNodes(object, new Map([["arm", [arm]], ["wrist", [wrist]]]), ["root", "arm", "wrist"], rest);

    /** Where a node stands, and where its X and Y point. */
    const look = (node: THREE.Object3D): number[][] => {
      const turn: THREE.Quaternion = node.getWorldQuaternion(new THREE.Quaternion());
      return [
        node.getWorldPosition(new THREE.Vector3()),
        new THREE.Vector3(1, 0, 0).applyQuaternion(turn),
        new THREE.Vector3(0, 1, 0).applyQuaternion(turn),
      ].map((at: THREE.Vector3): number[] => at.toArray());
    };
    for (const [frames, root, ofArm, ofWrist] of [
      // A quarter turn about X takes the Y above the link to Z, one about Y leaves it.
      [
        Float64Array.of(5, 0, 0, 0, 1, 0, 0, 10, 2, 0, ...ABOUT_X, 10, 2, 5, ...ABOUT_Y),
        [5, 0, 0], [[10, 2, 1], [0, 0, 1], [-1, 0, 0]], [[10, 3, 5], [0, 1, 0], [0, 0, 1]],
      ],
      [rest, [0, 0, 0], [[0, 3, 0], [0, 1, 0], [-1, 0, 0]], [[-2, 5, 0], [0, 1, 0], [-1, 0, 0]]],
    ] as const) {
      write(frames, frames);
      object.updateMatrixWorld(true);
      for (const [actual, expected] of [[[object.position.toArray()], [root]], [look(arm), ofArm], [look(wrist), ofWrist]] as const)
        for (const [i, value] of expected.flat().entries())
          assert.ok(Math.abs(actual.flat()[i]! - value) <= 1e-12, `${actual.join(" | ")} is not ${expected.join(" | ")}`);
    }
  });
});
