import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanPostureRawEligible } from "./humanPostureRawEligible";

const FREE: IAutoMovieHumanLimbGoal = {
  point: { x: 0.1, y: 0.1, z: 0.2 },
  bend: { x: 0.1, y: 0.5, z: 0.6 },
};

function posture(
  limbs: IAutoMovieMotionHumanPosture["limbs"],
  digits?: IAutoMovieMotionHumanPosture["digits"],
): IAutoMovieMotionHumanPosture {
  return { root: { x: 0, y: 1, z: 0 }, yaw: 0, pitch: 0, roll: 0, joints: {}, limbs, digits };
}

test("admits a posture of free leg goals, or none", () => {
  assert.ok(humanPostureRawEligible(posture({})));
  assert.ok(humanPostureRawEligible(posture({ leftLeg: FREE, rightLeg: FREE })));
});

test("refuses digit goals, arm goals and a leg goal with a solving context", () => {
  assert.ok(!humanPostureRawEligible(posture({}, {})));
  assert.ok(!humanPostureRawEligible(posture({ leftArm: FREE })));
  assert.ok(!humanPostureRawEligible(posture({ leftLeg: { ...FREE, planted: true } })));
});
