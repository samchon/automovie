import type {
  IAutoMovieMotionHumanBody,
  IAutoMoviePhysicalProfile,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { prepareCarrier } from "./prepareCarrier";

describe("place-human-simulation-impulses/prepareCarrier", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const keep = new Set(["hips", "leftUpperArm"]);
  const profile: IAutoMoviePhysicalProfile = {
    ...body.profile,
    segments: body.profile.segments.filter(({ bone }) => keep.has(bone)),
    joints: [],
  };

  test("maps simulated bones to themselves and climbs the rig to the nearest simulated ancestor", () => {
    const carrier = prepareCarrier(body, profile);
    assert.equal(carrier("hips"), "hips");
    assert.equal(carrier("leftUpperArm"), "leftUpperArm");
    assert.equal(carrier("leftLowerArm"), "leftUpperArm");
    assert.equal(carrier("leftHand"), "leftUpperArm");
    assert.equal(carrier("head"), "hips");
    assert.equal(carrier("rightHand"), "hips");
  });
});
