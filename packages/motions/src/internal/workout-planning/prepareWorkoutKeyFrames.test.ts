import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { exerciseKeyStanding } from "../exercise-keys/exerciseKeyStanding";
import { prepareWorkoutKeyFrames } from "./prepareWorkoutKeyFrames";

describe("prepareWorkoutKeyFrames", async () => {
  const body = await humanFixtureBody("m-average");
  const standing = exerciseKeyStanding(body);

  test("resolves the requested bone subset matching the full resolve and omits unrequested bones", () => {
    const full = prepareWorkoutKeyFrames(body)(standing);
    const subset = prepareWorkoutKeyFrames(body, ["hips", "head"])(standing);
    assert.deepEqual(
      subset.bones[AutoMovieEngineBoneIndex.hips],
      full.bones[AutoMovieEngineBoneIndex.hips],
    );
    assert.deepEqual(
      subset.bones[AutoMovieEngineBoneIndex.head],
      full.bones[AutoMovieEngineBoneIndex.head],
    );
    assert.equal(subset.bones[AutoMovieEngineBoneIndex.leftHand], undefined);
  });
});
