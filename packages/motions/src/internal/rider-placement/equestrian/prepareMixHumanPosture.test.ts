import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieHumanLimbGoal, IAutoMovieMotionHumanPosture, IAutoMovieQuaternion } from "@automovie/interface";

import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMixHumanPosture } from "./prepareMixHumanPosture";

/** Rounding of a few products and one slerp. */
const ROUNDING: number = 1e-12;

/** A limb goal at a point, planted or not. */
function goal(x: number, planted: boolean): IAutoMovieHumanLimbGoal {
  return {
    point: { x, y: 1, z: 0 },
    bend: { x, y: 1, z: -0.5 },
    planted,
  };
}

/** The posture without the layer. */
const FROM: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 0.9, z: 0 },
  yaw: 10,
  pitch: 0,
  roll: 0,
  joints: { spine: [10, 0, 0], neck: [4, 0, 0] },
  limbs: { leftArm: goal(0, true), rightLeg: goal(0.2, true) },
};

/** The posture with it. */
const TO: IAutoMovieMotionHumanPosture = {
  root: { x: 1, y: 0.8, z: 2 },
  yaw: 50,
  pitch: 20,
  roll: -10,
  joints: { spine: [30, 10, 0], head: [8, 0, 0] },
  limbs: { leftArm: goal(1, false), rightArm: goal(-1, false) },
  rotation: {
    about: { x: 0, y: 1, z: 0 },
    turn: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90),
  },
};

describe("prepareMixHumanPosture", () => {
  const mix = prepareMixHumanPosture(FROM, TO);
  const q: IAutoMovieMotionHumanPosture = mix(0.25);

  test("returns the postures themselves at and past the ends", () => {
    assert.equal(mix(0), FROM);
    assert.equal(mix(-1), FROM);
    assert.equal(mix(1), TO);
    assert.equal(mix(2), TO);
  });

  test("moves the root, heading and joints linearly, a missing joint from zero", () => {
    assert.ok(vclose(q.root, { x: 0.25, y: 0.875, z: 0.5 }, ROUNDING));
    assert.ok(nclose(q.yaw, 20, ROUNDING) && nclose(q.pitch, 5, ROUNDING) && nclose(q.roll, -2.5, ROUNDING));
    q.joints.spine!.forEach((v: number, i: number): void => assert.ok(nclose(v, [15, 2.5, 0][i]!, ROUNDING)));
    assert.ok(nclose(q.joints.neck![0], 3, ROUNDING));
    assert.ok(nclose(q.joints.head![0], 2, ROUNDING));
  });

  test("moves a goal both set and keeps its planting, and keeps a one-sided goal as it is", () => {
    assert.ok(nclose(q.limbs.leftArm!.point.x, 0.25, ROUNDING));
    assert.ok(nclose(q.limbs.leftArm!.bend.x, 0.25, ROUNDING));
    assert.equal(q.limbs.leftArm!.planted, true);
    assert.equal(q.limbs.rightLeg, FROM.limbs.rightLeg);
    assert.equal(q.limbs.rightArm, TO.limbs.rightArm);
  });

  test("slerps the whole-body turn from the identity, 22.5 degrees about +X at a quarter", () => {
    const turn: IAutoMovieQuaternion = q.rotation!.turn;
    assert.ok(Math.abs(Math.abs(turn.x * Math.sin(Math.PI / 16) + turn.w * Math.cos(Math.PI / 16)) - 1) <= ROUNDING);
  });
});
