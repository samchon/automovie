import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanTrunkPoseBend } from "./prepareHumanTrunkPoseBend";
import { prepareHumanTrunkPoseDistribute } from "./prepareHumanTrunkPoseDistribute";
import { prepareHumanTrunkPoseRoom } from "./prepareHumanTrunkPoseRoom";

describe("prepareHumanTrunkPoseBend", async () => {
  const body = await humanFixtureBody("m-average");
  const weights = { lumbar: 0.5, thoracic: 0.3, cervical: 0.2 };
  const bend = prepareHumanTrunkPoseBend(body, weights);
  const upright: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 1, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { hips: [0, 0, 0], leftUpperLeg: [10, 0, 0] },
    limbs: {},
  };
  const spinal = (posture: IAutoMovieMotionHumanPosture, axis: 0 | 1): number[] =>
    [posture.joints.spine![axis], posture.joints.chest![axis], posture.joints.neck![axis]];

  test("shares a forward flexion over the lumbar, thoracic and cervical joints within their rooms", () => {
    const bent = bend(upright, 30, 0);
    const shares = prepareHumanTrunkPoseDistribute([0.5, 0.3, 0.2])(30, [
      prepareHumanTrunkPoseRoom(body, "spine", 0)(0, 1),
      prepareHumanTrunkPoseRoom(body, "chest", 0)(0, 1),
      prepareHumanTrunkPoseRoom(body, "neck", 0)(0, 1),
    ]);
    assert.deepEqual(spinal(bent, 0), shares);
    assert.deepEqual(spinal(bent, 1), [0, 0, 0]);
    assert.ok(nclose(shares.reduce((sum, share) => sum + share, 0), 30, 1e-9));
  });

  test("bends to the left as a negative abduction and leaves the pelvis and the legs unchanged", () => {
    const bent = bend(upright, 0, 12);
    assert.ok(spinal(bent, 1).every((share) => share <= 0));
    assert.ok(nclose(spinal(bent, 1).reduce((sum, share) => sum + share, 0), -12, 1e-9));
    assert.deepEqual(bent.joints.hips, upright.joints.hips);
    assert.deepEqual(bent.joints.leftUpperLeg, upright.joints.leftUpperLeg);
    assert.equal(bent.root, upright.root);
  });

  test("adds to the spinal angles already present and leaves the joints alone without a bend", () => {
    const bent = bend({ ...upright, joints: { ...upright.joints, chest: [5, 0, 3] } }, 0, 0);
    assert.deepEqual(bent.joints.chest, [5, 0, 3]);
    assert.equal(bent.joints.spine, undefined);
    const twice = bend(bend(upright, 10, 0), 10, 0);
    assert.ok(nclose(spinal(twice, 0).reduce((sum, share) => sum + share, 0), 20, 1e-9));
  });
});
