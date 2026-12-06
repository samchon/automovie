import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { humanSwordThrustRoll } from "./humanSwordThrustRoll";

describe("humanSwordThrustRoll", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("spans symmetric 0..180 deg with angular resolution yielding 1 mm tip arc at hand length", () => {
    const axis = humanSwordThrustRoll(body);
    assert.ok("from" in axis);
    if (!("from" in axis)) return;
    assert.equal(axis.from, 0);
    assert.equal(axis.to, 180);
    assert.equal(axis.unit, "deg");
    assert.equal(axis.symmetric, true);
    // Arc length = hand * (resolution * pi / 180) equals tolerance in metres.
    const arcMetres: number = body.measure.hand * ((axis.resolution * Math.PI) / 180);
    assert.ok(Math.abs(arcMetres - HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000) < 1e-12);
  });
});
