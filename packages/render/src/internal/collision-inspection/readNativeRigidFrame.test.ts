import type { IAutoMovieQuaternion } from "@automovie/interface";
import { Matrix4, Quaternion, Vector3 } from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readNativeRigidFrame } from "./readNativeRigidFrame";

const TURN: Quaternion = new Quaternion().setFromAxisAngle(new Vector3(1, 1, 0).normalize(), 0.9);

/** How far a read rotation is from TURN, as one minus the absolute cosine of their half-angle. */
function turnError(rotation: IAutoMovieQuaternion): number {
  return Math.abs(Math.abs(new Quaternion(rotation.x, rotation.y, rotation.z, rotation.w).dot(TURN)) - 1);
}

describe("readNativeRigidFrame", (): void => {
  test("reads the position and rotation of a rigid placement", (): void => {
    const frame = readNativeRigidFrame(new Matrix4().compose(new Vector3(1, -2, 3), TURN, new Vector3(1, 1, 1)), 1e-9);
    assert.ok(frame !== undefined);
    const { x, y, z } = frame.position;
    assert.ok(new Vector3(x, y, z).distanceTo(new Vector3(1, -2, 3)) < 1e-12);
    assert.ok(turnError(frame.rotation) < 1e-12);
  });

  test("discards a positive scale, uniform or not, when the basis is rotation times scale", (): void => {
    for (const scale of [new Vector3(2, 2, 2), new Vector3(0.5, 3, 1.5)]) {
      const frame = readNativeRigidFrame(new Matrix4().compose(new Vector3(), TURN, scale), 1e-9);
      assert.ok(frame !== undefined, scale.toArray().join(","));
      assert.ok(turnError(frame.rotation) < 1e-12);
    }
  });

  test("refuses a mirroring placement, whose basis has no positive axes", (): void => {
    assert.equal(readNativeRigidFrame(new Matrix4().makeScale(-1, 1, 1), 1e-9), undefined);
  });

  test("refuses a degenerate axis and a sheared basis", (): void => {
    assert.equal(readNativeRigidFrame(new Matrix4().makeScale(1, 0, 1), 1e-9), undefined);
    assert.equal(readNativeRigidFrame(new Matrix4().makeShear(0.2, 0, 0, 0, 0, 0), 1e-9), undefined);
  });

  test("admits a shear within the tolerance and reads nothing for no matrix", (): void => {
    assert.notEqual(readNativeRigidFrame(new Matrix4().makeShear(1e-7, 0, 0, 0, 0, 0), 1e-6), undefined);
    assert.equal(readNativeRigidFrame(undefined, 1e-6), undefined);
  });
});
