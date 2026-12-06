import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanPostureTrajectory } from "./prepareHumanPostureTrajectory";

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
  const at: (t: number) => IAutoMovieMotionHumanPosture = prepareHumanPostureTrajectory([
    { time: 1, posture: begin },
    { time: 3, posture: end },
  ]);
  const terminal: IAutoMovieMotionHumanPosture = at(4);
  assert.equal(terminal.limbs.leftLeg, undefined);
  assert.equal(terminal.limbs.leftArm?.reach, "exact");
  assert.equal(terminal.yaw, 190);

  const half: IAutoMovieMotionHumanPosture = at(2);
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

/** A posture at a heading, a forearm twist and a left-hand goal rotation. */
function turned(
  yaw: number,
  twist: number,
  rotation: IAutoMovieQuaternion,
): IAutoMovieMotionHumanPosture {
  return {
    root: { x: 0, y: 0.9, z: 0 },
    yaw,
    pitch: 0,
    roll: 0,
    joints: { leftLowerArm: [0, 0, twist] },
    limbs: {
      leftArm: {
        point: { x: 0.3, y: 1, z: 0.2 },
        bend: { x: 0.3, y: 1, z: -0.5 },
        rotation,
      },
    },
  };
}

test("unwraps headings and twists the short way and keeps one rotation hemisphere", () => {
  // Raw headings and twists wrapped into [-180, 180); each knot unwraps to
  // the value nearest the one before by whole turns. The hand's rotation
  // alternates between the identity and its negative, the same rotation.
  const yaws: readonly number[] = [170, -170, -150, 170];
  const twists: readonly number[] = [170, -170, -150, -130];
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const opposite: IAutoMovieQuaternion = { x: -0, y: -0, z: -0, w: -1 };
  const at: (t: number) => IAutoMovieMotionHumanPosture = prepareHumanPostureTrajectory(
    yaws.map((yaw: number, k: number) => ({
      time: k,
      posture: turned(yaw, twists[k]!, k % 2 === 0 ? identity : opposite),
    })),
  );
  [170, 190, 210, 170].forEach((yaw: number, k: number): void => {
    assert.ok(Math.abs(at(k).yaw - yaw) <= 1e-9);
    assert.ok(Math.abs(at(k).joints.leftLowerArm![2] - [170, 190, 210, 230][k]!) <= 1e-9);
  });
  // Turns at most 40° a second apart move at most 2° per 0.01 s on the
  // minimum-jerk path, far below a 360° jump.
  const reads: IAutoMovieMotionHumanPosture[] = Array.from(
    { length: 301 },
    (_: unknown, i: number): IAutoMovieMotionHumanPosture => at(i / 100),
  );
  reads.forEach((read, i: number): void => {
    assert.ok(Math.abs(Math.abs(read.limbs.leftArm!.rotation!.w) - 1) <= 1e-9);
    if (i === 0) return;
    assert.ok(Math.abs(read.yaw - reads[i - 1]!.yaw) <= 2);
    assert.ok(
      Math.abs(read.joints.leftLowerArm![2] - reads[i - 1]!.joints.leftLowerArm![2]) <= 2,
    );
  });
});

test("follows the minimum-jerk share between two knots and holds them outside", () => {
  // Two knots make one rest-to-rest quintic: a + (b − a)·s(u) with
  // s(u) = 10u³ − 15u⁴ + 6u⁵ (Flash and Hogan 1985).
  function share(u: number): number {
    return 10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5;
  }
  const first: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 1, z: 0 },
    yaw: 350,
    pitch: 0,
    roll: 0,
    joints: { hips: [0, 0, 0] },
    limbs: {
      leftLeg: {
        point: { x: 0, y: 0, z: 0 },
        bend: { x: 0, y: 0.5, z: 1 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        planted: true,
      },
    },
  };
  const last: IAutoMovieMotionHumanPosture = {
    root: { x: 2, y: 1, z: 0 },
    yaw: 10,
    pitch: 0,
    roll: 0,
    joints: { hips: [10, 0, 0], chest: [4, 0, 0] },
    limbs: {
      leftLeg: {
        point: { x: 2, y: 0, z: 0 },
        bend: { x: 2, y: 0.5, z: 1 },
        rotation: { x: 0, y: 0, z: 0, w: -1 },
        planted: false,
      },
    },
  };
  const at: (t: number) => IAutoMovieMotionHumanPosture = prepareHumanPostureTrajectory([
    { time: 0, posture: first },
    { time: 2, posture: last },
  ]);
  assert.deepEqual(at(-1).root, first.root);
  assert.deepEqual(at(3).root, last.root);
  function near(actual: number, expected: number): void {
    assert.ok(Math.abs(actual - expected) <= 1e-12, `${actual} against ${expected}`);
  }
  near(at(0.5).root.x, 2 * share(0.25));
  near(at(1).joints.hips![0], 5);
  // A joint the first knot leaves out starts from zero.
  near(at(1).joints.chest![0], 2);
  // 350° to 10° turns the short way, through 360°.
  near(at(1).yaw, 360);
  // The planted flag is the knot's at or before.
  assert.equal(at(1).limbs.leftLeg!.planted, true);
  assert.equal(at(2).limbs.leftLeg!.planted, false);
});
