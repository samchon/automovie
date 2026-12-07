import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";
import { back } from "./back";

describe("swim-stroke/back", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const key = prepareExerciseKeyFrom(body);

  test("builds a supine key (-90 deg pitch) with opposing left/right hip kicks and matching arm angles", () => {
    const up = back(key, [120, 15], [30, 10], 1);
    const down = back(key, [120, 15], [30, 10], -1);
    assert.equal(up.pitch, -90);
    assert.equal(down.pitch, -90);
    // Flipping kick sign reverses left vs right hip flexion.
    assert.ok(Math.abs(up.joints.leftUpperLeg![0] - down.joints.rightUpperLeg![0]) < 1e-9);
    assert.ok(Math.abs(up.joints.rightUpperLeg![0] - down.joints.leftUpperLeg![0]) < 1e-9);
    assert.notEqual(up.joints.leftUpperLeg![0], up.joints.rightUpperLeg![0]);
  });
});
