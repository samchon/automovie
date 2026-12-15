import { nclose, qclose, vclose } from "@automovie/config";
import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareSelectHumanPostureGoals } from "../body-kinematics/prepareSelectHumanPostureGoals";
import { prepareReadPreparedLimbFrame } from "../prepared-track-sampling/prepareReadPreparedLimbFrame";
import { prepareReadPreparedScalar } from "../prepared-track-sampling/prepareReadPreparedScalar";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareHumanGoalTracks } from "./prepareHumanGoalTracks";

test("a prescribed hand skips the opposite plant in both fits", async () => {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const leftArm = {
    point: { x: 0.25, y: 1.1, z: 0.25 },
    bend: { x: 0, y: 0, z: -1 },
    seed: { swivel: 0, branch: 0 },
    planted: true,
  };
  let reads: number = 0;
  const rightArm = {
    ...leftArm,
    get point() {
      ++reads;
      return { x: -0.25, y: 1.1, z: 0.25 };
    },
  };
  function tracks(limbs: IAutoMovieMotionHumanPosture["limbs"]) {
    const posture = { ...context.entry.posture, limbs, digits: undefined };
    return prepareHumanGoalTracks(context, [
      { type: "stop", time: 0, posture },
      { type: "stop", time: 1, posture },
    ], 0, 1, ["leftArm"]);
  }
  const selected = tracks({ leftArm, rightArm });
  assert.equal(reads, 0);
  assert.equal(selected.length, 1);
  const actual = selected[0];
  const isolated = tracks({ leftArm })[0];
  assert.ok(actual?.type === "limb" && isolated?.type === "limb");
  assert.equal(actual.limb, "leftArm");
  const a = prepareReadPreparedLimbFrame(actual)(0);
  const b = prepareReadPreparedLimbFrame(isolated)(0);
  assert.ok(vclose(a.position, b.position, 1e-12));
  assert.ok(qclose(a.rotation, b.rotation, 1e-12));
  for (const key of ["swivel", "twist"] as const)
    assert.ok(nclose(prepareReadPreparedScalar(actual[key])(0), prepareReadPreparedScalar(isolated[key])(0), 1e-12));

  const select = prepareSelectHumanPostureGoals(body, ["leftHand"]);
  const leg = { point: { x: 0, y: 0, z: 0 }, bend: { x: 0, y: 0, z: 1 } };
  const standing = { leftArm, rightArm, leftLeg: leg };
  assert.equal(select({ ...context.entry.posture, limbs: standing, digits: undefined }), standing);
  const right = prepareSelectHumanPostureGoals(body, ["rightHand"]);
  const searched = { leftArm: { ...leftArm, seed: undefined }, rightArm };
  assert.equal(right({ ...context.entry.posture, limbs: searched, digits: undefined }), searched);
  for (const goal of [
    { ...leftArm, seed: undefined },
    { ...leftArm, on: "rightHand" as const },
  ]) {
    const limbs = { leftArm: goal, rightArm };
    assert.equal(select({ ...context.entry.posture, limbs, digits: undefined }).rightArm, rightArm);
  }
});
