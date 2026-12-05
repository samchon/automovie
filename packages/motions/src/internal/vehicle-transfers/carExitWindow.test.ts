import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IAdmitCarExitSillInput } from "./IAdmitCarExitSillInput";
import { admitCarExitSill } from "./admitCarExitSill";
import { prepareCarExitAnkleAt } from "./prepareCarExitAnkleAt";

const through: IAdmitCarExitSillInput["through"] = {
  id: "rear",
  at: { x: 0, y: 0, z: 0 },
  across: { x: 1, y: 0, z: 0 },
  width: 2,
  height: 1.5,
};
const left: IAutoMovieVector3 = { x: -0.5, y: 1, z: -1 };
const right: IAutoMovieVector3 = { x: 0, y: 0.5, z: -3 };
const leftGoal: IAutoMovieVector3 = { x: 0.5, y: 0, z: 3 };
const rightGoal: IAutoMovieVector3 = { x: 1, y: 0.5, z: 1 };
const aperture: IAdmitCarExitSillInput = {
  starts: {
    left: { ankle: left, bend: left, yaw: 0 },
    right: { ankle: right, bend: right, yaw: 0 },
  },
  landing: {
    root: { x: 0, y: 1, z: 1 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {
      leftLeg: { point: leftGoal, bend: leftGoal },
      rightLeg: { point: rightGoal, bend: rightGoal },
    },
  },
  through,
  gap: 0.25,
  outward: (point: IAutoMovieVector3): number => point.z,
  along: (point: IAutoMovieVector3): number => point.x,
};

test("admits each ankle at its own plane-crossing fraction and jamb clearance", () => {
  // The left ankle crosses at a quarter of its path, the right at three quarters.
  assert.deepEqual(admitCarExitSill(aperture), {
    left: { x: -0.25, y: 0.75, z: 0 },
    right: { x: 0.75, y: 0.5, z: 0 },
  });
  assert.throws(
    () => admitCarExitSill({ ...aperture, through: { ...through, width: 1.75 } }),
    (error: unknown): boolean => {
      assert.ok(error instanceof AutoMovieMotionHumanRefusal);
      assert.equal(error.kind, "reach");
      assert.equal(error.axis, "aperture");
      assert.deepEqual(error.feasible, {
        kind: "range",
        minimum: 2,
        maximum: null,
        unit: "m",
      });
      return true;
    },
  );
});

test("refuses a seated or landing ankle on the wrong side of the door", () => {
  const wrongStart: IAdmitCarExitSillInput = {
    ...aperture,
    starts: {
      ...aperture.starts,
      left: { ...aperture.starts.left, ankle: { ...left, z: 0 } },
    },
  };
  const wrongLanding: IAdmitCarExitSillInput = {
    ...aperture,
    landing: {
      ...aperture.landing,
      limbs: {
        ...aperture.landing.limbs,
        rightLeg: { point: { ...rightGoal, z: 0 }, bend: rightGoal },
      },
    },
  };
  for (const given of [wrongStart, wrongLanding])
    assert.throws(
      () => admitCarExitSill(given),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "base" &&
        error.axis === "aperture",
    );
});

test("lifts before translating, crosses at clearance height and lowers outside", () => {
  const at = prepareCarExitAnkleAt(
    { x: 0, y: 1, z: -2 },
    { x: 2, y: 0, z: 0 },
    { x: 4, y: 0, z: 2 },
    2,
    0.25,
  );
  assert.deepEqual([0.875, 0.125, 0.375, 0.5, 0.625, 0, 1, 0.5].map(at), [
    { x: 4, y: 1, z: 2 },
    { x: 0, y: 1.5, z: -2 },
    { x: 1, y: 2, z: -1 },
    { x: 2, y: 2, z: 0 },
    { x: 3, y: 2, z: 1 },
    { x: 0, y: 1, z: -2 },
    { x: 4, y: 0, z: 2 },
    { x: 2, y: 2, z: 0 },
  ]);
});
