import type {
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalJoint,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareMobile } from "./prepareMobile";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** A rotation of `degrees` about one coordinate axis. */
function about(axis: "x" | "y" | "z", degrees: number): IAutoMovieQuaternion {
  const half: number = (degrees * Math.PI) / 360;
  return { x: 0, y: 0, z: 0, [axis]: Math.sin(half), w: Math.cos(half) };
}

/** A shoulder joint from the chest to the left upper arm with the given free axes. */
function shoulder(
  axes: { channel: string; axis: "x" | "y" | "z"; coordinateSign?: number }[],
  childFrame: IAutoMovieQuaternion = IDENTITY,
): IAutoMoviePhysicalJoint {
  return {
    parent: "chest",
    child: "leftUpperArm",
    parentFrame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
    childFrame: { position: { x: 0, y: 0, z: 0 }, rotation: childFrame },
    axes,
  } as unknown as IAutoMoviePhysicalJoint;
}

function bodies(
  chest: IAutoMovieQuaternion,
  arm: IAutoMovieQuaternion,
): IAutoMoviePhysicalFrame["bodies"][string] {
  return {
    chest: { position: { x: 0, y: 0, z: 0 }, rotation: chest },
    leftUpperArm: { position: { x: 0, y: 0, z: 0 }, rotation: arm },
  } as unknown as IAutoMoviePhysicalFrame["bodies"][string];
}

function near(actual: number | null, expected: number, label: string): void {
  assert.ok(actual !== null && Math.abs(actual - expected) < 1e-9, `${label}: ${actual} vs ${expected}`);
}

describe("prepareMobile", () => {
  test("reads each free axis's angle on its clinical axis about the bone's rest", () => {
    const read = prepareMobile(
      "leftUpperArm",
      shoulder([
        { channel: "leftShoulder.flexion", axis: "x" },
        { channel: "leftShoulder.abduction", axis: "z", coordinateSign: -1 },
      ]),
    );
    const pose = read(bodies(IDENTITY, about("x", 30)));
    assert.equal(pose.bone, "leftUpperArm");
    near(pose.flexion, 30, "flexion");
    // The abduction rest is 90 degrees.
    near(pose.abduction, 90, "abduction at its rest");
    assert.equal(pose.twist, null);

    near(read(bodies(IDENTITY, about("z", 20))).abduction, 70, "abduction against its sign");
  });

  test("reads the child relative to the parent through both joint frames", () => {
    const read = prepareMobile(
      "leftUpperArm",
      shoulder([{ channel: "leftShoulder.flexion", axis: "x" }], about("y", 90)),
    );
    // A turned chest carries the arm with it; the joint reads only the difference.
    const chest: IAutoMovieQuaternion = about("y", 40);
    const yaw90: IAutoMovieQuaternion = about("y", -90);
    // arm * childFrame = chest * rotX(25), so arm = chest * rotX(25) * childFrame^-1.
    const local: IAutoMovieQuaternion = about("x", 25);
    const product = (a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): IAutoMovieQuaternion => ({
      x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
      y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
      z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
      w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
    });
    near(read(bodies(chest, product(product(chest, local), yaw90))).flexion, 25, "relative flexion");
  });

  test("reads the same angle from either sign of the quaternion", () => {
    const read = prepareMobile("leftUpperArm", shoulder([{ channel: "leftShoulder.flexion", axis: "x" }]));
    const q: IAutoMovieQuaternion = about("x", -50);
    const negated: IAutoMovieQuaternion = { x: -q.x, y: -q.y, z: -q.z, w: -q.w };
    near(read(bodies(IDENTITY, q)).flexion, -50, "positive w");
    near(read(bodies(IDENTITY, negated)).flexion, -50, "negative w");
  });

  test("reads the last free axis that names a clinical axis", () => {
    const read = prepareMobile(
      "leftUpperArm",
      shoulder([
        { channel: "leftShoulder.twist", axis: "x" },
        { channel: "leftShoulder.twist", axis: "y" },
      ]),
    );
    near(read(bodies(IDENTITY, about("y", 15))).twist, 15, "twist on y");
    assert.equal(read(bodies(IDENTITY, about("y", 15))).flexion, null);
  });
});
