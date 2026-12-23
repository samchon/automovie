import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { composeRecoveryHumanRootPose } from "./composeRecoveryHumanRootPose";

function applyPivotTransform(
  pose: IAutoMovieRigidTransform,
  pivot: IAutoMovieVector3,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  const local = AutoMovieGeometryVector3.subtract(point, pivot);
  const rotated = AutoMovieGeometryQuaternion.rotateVector(pose.rotation, local);
  return AutoMovieGeometryVector3.add(
    AutoMovieGeometryVector3.add(rotated, pivot),
    pose.position,
  );
}

describe("composeRecoveryHumanRootPose", () => {
  test("eliminates pivot drift under 180-degree world yaw with nonzero pelvis origin", () => {
    const bindPivot: IAutoMovieVector3 = { x: 0.015, y: 0.94, z: -0.02 };
    const root: IAutoMovieRigidTransform = {
      position: { x: 0.12, y: -0.04, z: 0.31 },
      rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(0.35),
    };
    const external: IAutoMovieRigidTransform = {
      position: { x: -0.8, y: 0.25, z: 1.4 },
      rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(Math.PI),
    };

    const composed = composeRecoveryHumanRootPose(root, external, bindPivot);
    const sampleVertex: IAutoMovieVector3 = { x: 0.18, y: 1.52, z: -0.11 };

    const viaComposed = applyPivotTransform(composed, bindPivot, sampleVertex);
    const afterRoot = applyPivotTransform(root, bindPivot, sampleVertex);
    const expected = AutoMovieGeometryVector3.add(
      AutoMovieGeometryQuaternion.rotateVector(external.rotation, afterRoot),
      external.position,
    );

    assert.ok(Math.abs(viaComposed.x - expected.x) <= 1e-14);
    assert.ok(Math.abs(viaComposed.y - expected.y) <= 1e-14);
    assert.ok(Math.abs(viaComposed.z - expected.z) <= 1e-14);
  });
});
