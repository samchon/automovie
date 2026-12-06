import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSameFrame } from "./prepareSameFrame";

/** A posture on a frame, with the given joints. */
function posture(
  root: IAutoMovieMotionHumanPosture["root"],
  yaw: number,
  joints: IAutoMovieMotionHumanPosture["joints"] = {},
): IAutoMovieMotionHumanPosture {
  return { root, yaw, pitch: 0, roll: 0, joints, limbs: {} };
}

describe("prepareSameFrame", () => {
  const same: (posture: IAutoMovieMotionHumanPosture) => boolean = prepareSameFrame(
    posture({ x: 1, y: 0.9, z: -2 }, 0.5),
  );

  test("accepts a posture on the same root and heading whatever its joints", () => {
    assert.equal(same(posture({ x: 1, y: 0.9, z: -2 }, 0.5, { spine: [0.3, 0, 0] })), true);
  });

  test("refuses a moved root or a turned heading", () => {
    assert.equal(same(posture({ x: 1.000001, y: 0.9, z: -2 }, 0.5)), false);
    assert.equal(same(posture({ x: 1, y: 0.9, z: -2 }, 0.50001)), false);
  });

  test("tells signed zeros apart", () => {
    const zero: (posture: IAutoMovieMotionHumanPosture) => boolean = prepareSameFrame(
      posture({ x: 0, y: 0, z: 0 }, 0),
    );
    assert.equal(zero(posture({ x: -0, y: 0, z: 0 }, 0)), false);
  });
});
