import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { HUMAN_TRUNK_POSE_RHYTHM } from "../compose/HUMAN_TRUNK_POSE_RHYTHM";
import { prepareHumanTrunkPosePelvisPitch } from "./prepareHumanTrunkPosePelvisPitch";

describe("prepareHumanTrunkPosePelvisPitch", () => {
  const pelvis = prepareHumanTrunkPosePelvisPitch();

  test("gives the pelvis its rhythm share of a forward inclination", () => {
    // Esola et al. (1996): the pelvis takes 0.64 of a forward bend.
    assert.equal(HUMAN_TRUNK_POSE_RHYTHM.pelvis, 0.64);
    assert.ok(nclose(pelvis(20), 12.8, 1e-12));
  });

  test("caps the share at the pelvis's room and never tips it backward", () => {
    assert.deepEqual([pelvis(20, 5), pelvis(20, -3), pelvis(20, 0)], [5, 0, 0]);
  });

  test("gives a backward or level inclination to the pelvis whole", () => {
    assert.deepEqual([pelvis(-10), pelvis(-10, 2), pelvis(0)], [-10, -10, 0]);
  });
});
