import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { entered } from "./entered";

describe("entered", () => {
  test("holds the entered posture at every ratio and lowers nothing", () => {
    const posture: IAutoMovieMotionHumanPosture = {
      root: { x: 0, y: 0.9, z: 0 },
      yaw: 0.3,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {},
    };
    const lowered: IAutoMovieMotionHumanPosture = { ...posture, root: { x: 0, y: 0.7, z: 0 } };
    const stance = entered(posture);
    assert.equal(stance.posture, posture);
    for (const ratio of [0, 0.5, 1]) {
      assert.equal(stance.at(ratio), posture);
      assert.equal(stance.lower(lowered, ratio), lowered);
    }
  });
});
