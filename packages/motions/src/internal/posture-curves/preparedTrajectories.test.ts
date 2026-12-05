import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";

import { prepareHumanKnotTrajectory } from "./prepareHumanKnotTrajectory";
import { prepareHumanPostureTrajectory } from "./prepareHumanPostureTrajectory";

test("prepares absolute knot arrivals separated by zero-velocity dwells", () => {
  const trajectory = prepareHumanKnotTrajectory(
    [
      { position: [1], dwell: 0.5 },
      { position: [9], dwell: 0.5 },
      { position: [5], dwell: 0.25 },
    ],
    { kind: "fixed", times: [3, 5, 7] },
  );
  assert.equal(trajectory.start, 3);
  assert.equal(trajectory.end, 7.25);

  // A rest-to-rest move is halfway complete at its midpoint. The
  // maximum derivative is 15/8 of distance over duration.
  assert.deepEqual([6.25, 3.25, 4.25, 5.25, 8, 2, 6.25].map(trajectory.position), [
    [7],
    [1],
    [5],
    [9],
    [5],
    [1],
    [7],
  ]);
  assert.deepEqual(trajectory.state(4.25).velocity, [10]);
  assert.deepEqual(trajectory.state(6.25).velocity, [-5]);
  assert.deepEqual(trajectory.state(5.25), {
    position: [9],
    velocity: [0],
    acceleration: [0],
    jerk: [0],
  });
});

test("keeps a single fixed move's normalized coefficients and independent readers", () => {
  const original = prepareHumanKnotTrajectory(
    [{ position: [1], dwell: 0 }, { position: [5], dwell: 0 }],
    { kind: "fixed", times: [0, 2] },
  );
  const updated = prepareHumanKnotTrajectory(
    [{ position: [1], dwell: 0 }, { position: [9], dwell: 0 }],
    { kind: "fixed", times: [0, 2] },
  );
  assert.deepEqual(original.quintics, [
    { end: 2, coefficients: [[1, 0, 0, 40, -60, 24]] },
  ]);
  assert.deepEqual(original.position(0.5), [181 / 128]);
  assert.deepEqual(updated.position(1), [5]);
  assert.deepEqual(original.position(1), [3]);
});

test("interpolates shared posture goals and keeps a sparse support until the next knot", () => {
  const support: IAutoMovieHumanLimbGoal = {
    point: { x: 0, y: 0, z: 0 },
    bend: { x: 0, y: 1, z: 1 },
    planted: true,
  };
  const arm: IAutoMovieHumanLimbGoal = {
    point: { x: 0, y: 1, z: 2 },
    bend: { x: 0, y: 0, z: 1 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    reach: "toward",
  };
  const begin: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 1, z: 0 },
    yaw: 170,
    pitch: 0,
    roll: 0,
    joints: { leftLowerArm: [170, 0, 0] },
    limbs: { leftArm: arm, leftLeg: support },
  };
  const end: IAutoMovieMotionHumanPosture = {
    root: { x: 4, y: 1, z: 0 },
    yaw: -170,
    pitch: 0,
    roll: 0,
    joints: { leftLowerArm: [-170, 0, 0] },
    limbs: {
      leftArm: {
        ...arm,
        point: { x: 4, y: 1, z: 2 },
        rotation: { x: 0, y: 0, z: 0, w: -1 },
        reach: "exact",
      },
    },
  };
  const at = prepareHumanPostureTrajectory([
    { time: 1, posture: begin },
    { time: 3, posture: end },
  ]);
  const terminal = at(4);
  assert.equal(terminal.limbs.leftLeg, undefined);
  assert.equal(terminal.limbs.leftArm?.reach, "exact");
  assert.equal(terminal.yaw, 190);

  const half = at(2);
  assert.deepEqual(half.root, { x: 2, y: 1, z: 0 });
  assert.equal(half.yaw, 180);
  assert.deepEqual(half.joints.leftLowerArm, [180, 0, 0]);
  assert.deepEqual(half.limbs.leftLeg, support);
  assert.deepEqual(half.limbs.leftArm, {
    ...arm,
    point: { x: 2, y: 1, z: 2 },
  });
  assert.deepEqual(at(1).root, begin.root);
  assert.deepEqual(at(2), half);
});
