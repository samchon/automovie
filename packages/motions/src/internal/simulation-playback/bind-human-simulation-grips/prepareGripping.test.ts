import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMoviePhysicalProfile } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IHumanSimulationMember } from "../IHumanSimulationMember";

import { prepareGripping } from "./prepareGripping";

describe("prepareGripping", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const profile: IAutoMoviePhysicalProfile = {
    segments: [
      { bone: "hips", shapes: [] },
      { bone: "leftUpperArm", shapes: [] },
    ],
    joints: [],
  } as unknown as IAutoMoviePhysicalProfile;
  const member: IHumanSimulationMember = {
    body,
    profile,
    riders: [[], []],
    targets: [],
  } as unknown as IHumanSimulationMember;

  test("indexes the profile's segments by bone", () => {
    const { member: kept, places } = prepareGripping(member);
    assert.equal(kept, member);
    assert.equal(places[AutoMovieEngineBoneIndex.hips], 0);
    assert.equal(places[AutoMovieEngineBoneIndex.leftUpperArm], 1);
    assert.equal(places[AutoMovieEngineBoneIndex.leftHand], undefined);
  });

  test("carries an unsimulated bone on its nearest simulated ancestor", () => {
    const { carrier } = prepareGripping(member);
    assert.equal(carrier("leftUpperArm"), "leftUpperArm");
    assert.equal(carrier("leftHand"), "leftUpperArm");
    assert.equal(carrier("leftLowerArm"), "leftUpperArm");
    assert.equal(carrier("head"), "hips");
    assert.equal(carrier("rightHand"), "hips");
  });
});
