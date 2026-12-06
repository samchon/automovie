import type { IAutoMovieMotionHumanEffector } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readHumanReachDistalShare } from "./readHumanReachDistalShare";

function effector(value: object): IAutoMovieMotionHumanEffector {
  return value as IAutoMovieMotionHumanEffector;
}

describe("readHumanReachDistalShare", () => {
  test("places an elbow or a knee at the middle joint", () => {
    assert.equal(readHumanReachDistalShare(effector({ type: "elbow", side: "left" })), 0);
    assert.equal(readHumanReachDistalShare(effector({ type: "knee", side: "right" })), 0);
  });

  test("reads a forearm's or a shin's stated share, or its documented default", () => {
    assert.equal(readHumanReachDistalShare(effector({ type: "forearm", side: "left", at: 0.3 })), 0.3);
    assert.equal(readHumanReachDistalShare(effector({ type: "forearm", side: "left" })), 0.5);
    assert.equal(readHumanReachDistalShare(effector({ type: "shin", side: "left", at: 0.2 })), 0.2);
    assert.equal(readHumanReachDistalShare(effector({ type: "shin", side: "left" })), 0.7);
  });

  test("has no share for an end effector or none", () => {
    assert.equal(readHumanReachDistalShare(effector({ type: "hand", side: "left", surface: "palm" })), undefined);
    assert.equal(readHumanReachDistalShare(undefined), undefined);
  });
});
