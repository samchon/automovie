import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { prepareStagedNodes } from "./prepareStagedNodes";

interface IRefPlace {
  readonly position: THREE.Vector3;
  readonly rotation: THREE.Quaternion;
}

function refCompose(outer: IRefPlace, inner: IRefPlace): IRefPlace {
  return {
    position: inner.position.clone().applyQuaternion(outer.rotation).add(outer.position),
    rotation: outer.rotation.clone().multiply(inner.rotation),
  };
}

function refInverse(p: IRefPlace): IRefPlace {
  const rotation: THREE.Quaternion = p.rotation.clone().conjugate();
  return {
    position: p.position.clone().negate().applyQuaternion(rotation),
    rotation,
  };
}

function refPlace(frames: Float64Array, index: number): IRefPlace {
  return {
    position: new THREE.Vector3().fromArray(frames, 7 * index),
    rotation: new THREE.Quaternion().fromArray(frames, 7 * index + 3),
  };
}

describe("prepareStagedNodes", (): void => {
  test("computes in-place staged node transforms identically to full quaternion composition across nested offsets and scales", (): void => {
    const object: THREE.Group = new THREE.Group();
    const mount: THREE.Group = new THREE.Group();
    const arm: THREE.Group = new THREE.Group();
    const spacer: THREE.Group = new THREE.Group();
    const wrist: THREE.Group = new THREE.Group();
    mount.position.set(0.3, 1.2, -0.4);
    mount.quaternion.setFromEuler(new THREE.Euler(0.2, -0.5, 0.3));
    mount.scale.setScalar(2);
    arm.position.set(0.5, -0.25, 0.75);
    arm.quaternion.setFromEuler(new THREE.Euler(-0.4, 0.8, -0.1));
    spacer.position.set(-0.2, 0.6, 0.1);
    spacer.quaternion.setFromEuler(new THREE.Euler(0.15, 0.25, -0.35));
    wrist.position.set(0.4, 0.1, -0.3);
    wrist.quaternion.setFromEuler(new THREE.Euler(0.5, -0.2, 0.4));
    wrist.updateMatrix();
    wrist.matrixAutoUpdate = false;
    object.add(mount.add(arm.add(spacer.add(wrist))));

    const ids: readonly string[] = ["root", "arm", "wrist"];
    const q0: THREE.Quaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.1, 0.2, -0.15)).normalize();
    const q1: THREE.Quaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.3, 0.4, 0.25)).normalize();
    const q2: THREE.Quaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5, -0.1, 0.35)).normalize();
    const still: Float64Array = Float64Array.of(
      0.1, 0.2, 0.3, q0.x, q0.y, q0.z, q0.w,
      1.0, 0.5, -0.2, q1.x, q1.y, q1.z, q1.w,
      1.6, 1.1, 0.4, q2.x, q2.y, q2.z, q2.w,
    );
    const nodes: ReadonlyMap<string, readonly THREE.Object3D[]> = new Map([
      ["arm", [arm]],
      ["wrist", [wrist]],
    ]);

    // Compute world transforms of arm & wrist relative to their rest links before binding.
    object.updateMatrixWorld(true);
    const armRestWorld: IRefPlace = {
      position: arm.getWorldPosition(new THREE.Vector3()),
      rotation: arm.getWorldQuaternion(new THREE.Quaternion()),
    };
    const wristRestWorld: IRefPlace = {
      position: wrist.getWorldPosition(new THREE.Vector3()),
      rotation: wrist.getWorldQuaternion(new THREE.Quaternion()),
    };
    const armInLink: IRefPlace = refCompose(refInverse(refPlace(still, 1)), armRestWorld);
    const wristInLink: IRefPlace = refCompose(refInverse(refPlace(still, 2)), wristRestWorld);

    const write = prepareStagedNodes(object, nodes, ids, still);
    for (let step: number = 0; step < 5; ++step) {
      const a: number = 0.3 * (step + 1);
      const r0: THREE.Quaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(a, -0.4 * a, 0.2 * a)).normalize();
      const r1: THREE.Quaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.5 * a, a, 0.3 * a)).normalize();
      const r2: THREE.Quaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.2 * a, 0.6 * a, -a)).normalize();
      const frames: Float64Array = Float64Array.of(
        2 * step - 1, 0.5 * step, -0.8 * step, r0.x, r0.y, r0.z, r0.w,
        2 * step + 0.4, 1.3 + 0.2 * step, 0.7 - 0.3 * step, r1.x, r1.y, r1.z, r1.w,
        2 * step + 1.1, 2.0 - 0.1 * step, 1.2 + 0.4 * step, r2.x, r2.y, r2.z, r2.w,
      );
      write(frames, frames);
      object.updateMatrixWorld(true);

      const expectedArm: IRefPlace = refCompose(refPlace(frames, 1), armInLink);
      const expectedWrist: IRefPlace = refCompose(refPlace(frames, 2), wristInLink);
      assert.ok(arm.getWorldPosition(new THREE.Vector3()).distanceTo(expectedArm.position) <= 1e-6);
      assert.ok(1 - Math.abs(arm.getWorldQuaternion(new THREE.Quaternion()).dot(expectedArm.rotation)) <= 1e-12);
      assert.ok(wrist.getWorldPosition(new THREE.Vector3()).distanceTo(expectedWrist.position) <= 1e-6);
      assert.ok(1 - Math.abs(wrist.getWorldQuaternion(new THREE.Quaternion()).dot(expectedWrist.rotation)) <= 1e-12);
    }
  });
});
