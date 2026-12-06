import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rankHumanTrack } from "./rankHumanTrack";

function joint(bone: AutoMovieHumanoidBone, entered?: true): IAutoMovieMotionHumanPreparedTrack {
  return {
    type: "joint",
    bone,
    start: 0,
    end: 1,
    angles: { times: [0], width: 3, degree: 0, coefficients: [0, 0, 0] },
    blend: "replace",
    ...(entered === undefined ? {} : { entered }),
  };
}

const ROOT: IAutoMovieMotionHumanPreparedTrack = {
  type: "root",
  start: 0,
  end: 1,
  position: { times: [0], width: 3, degree: 0, coefficients: [0, 0, 0] },
  rotation: { times: [0], width: 4, degree: 0, coefficients: [0, 0, 0], origins: [0, 0, 0, 1] },
};

test("writes the root and entered joints first, the trunk and head next, the limbs last", () => {
  assert.equal(rankHumanTrack(ROOT), 0);
  assert.equal(rankHumanTrack(joint("leftHand", true)), 0);
  assert.equal(rankHumanTrack(joint("spine")), 1);
  assert.equal(rankHumanTrack(joint("head")), 1);
  assert.equal(rankHumanTrack(joint("leftLowerArm")), 2);
  assert.equal(rankHumanTrack(joint("rightFoot")), 2);
});
