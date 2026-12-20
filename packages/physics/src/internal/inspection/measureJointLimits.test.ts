import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMoviePhysicalJoint, IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { measureJointLimits } from "./measureJointLimits";

const neutral: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };
const joint: IAutoMoviePhysicalJoint = {
  id: "hinge", parent: "upper", child: "lower", parentFrame: neutral, childFrame: neutral,
  axes: [{ axis: "x", minimum: -0.1, maximum: 0.4, stiffness: 0, damping: 0, maximumTorque: 1, channel: "turn" }],
};

test("the live frames cancel common motion and preserve twist under quaternion sign reversal", () => {
  const root = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
  const q = Q.multiply(root, { x: Math.sin(0.25), y: 0, z: 0, w: Math.cos(0.25) });
  for (const sign of [1, -1]) {
    const result = measureJointLimits(joint, { ...neutral, rotation: root }, { ...neutral,
      rotation: { x: q.x * sign, y: q.y * sign, z: q.z * sign, w: q.w * sign } });
    assert.ok(result.success);
    assert.ok(Math.abs(result.value[0]!.violation - 0.1) < 1e-12);
    assert.ok(result.value.slice(1).every(({ violation }) => violation < 1e-12));
  }
});

test("intrinsic ZYX coordinates retain a locked axis violation after a free-axis turn", () => {
  const z = Q.prepareAxisAngle({ x: 0, y: 0, z: 1 })(30);
  const x = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(10);
  const result = measureJointLimits({ ...joint, order: ["z", "y", "x"] }, neutral,
    { ...neutral, rotation: Q.multiply(z, x) });
  assert.ok(result.success);
  assert.ok(Math.abs(result.value[2]!.violation - Math.PI / 6) < 1e-12);
  assert.ok(Math.abs(result.value[0]!.angle - Math.PI / 18) < 1e-12);
});
