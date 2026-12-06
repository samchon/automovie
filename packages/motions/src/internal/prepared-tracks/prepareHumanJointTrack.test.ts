import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanJointTrack } from "./prepareHumanJointTrack";

test("keeps the bone and blend and prepares the angles as one vector quintic", () => {
  const joint = prepareHumanJointTrack({
    start: 0,
    end: 1,
    bone: "leftLowerArm",
    blend: "add",
    angles: [
      { type: "stop", time: 0, value: { x: 0, y: 0, z: 0 } },
      { type: "stop", time: 1, value: { x: 30, y: 0, z: 0 } },
    ],
  });
  assert.equal(joint.type, "joint");
  assert.equal(joint.bone, "leftLowerArm");
  assert.equal(joint.blend, "add");
  assert.equal(joint.angles.width, 3);
  // Flexion 30 (10u³ − 15u⁴ + 6u⁵); the other two angles stay at zero.
  const expected: readonly number[] = [0, 0, 0, 300, -450, 180, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  expected.forEach((value: number, i: number) =>
    assert.ok(Math.abs(joint.angles.coefficients[i]! - value) <= 1e-9, `c${i}`),
  );
});
