import { nclose, qclose, vclose } from "@automovie/config";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareReadHumanGoalLimb } from "../action-preparation/prepareReadHumanGoalLimb";
import { prepareRefitHumanPosture } from "../body-kinematics/prepareRefitHumanPosture";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareSelectHumanPostureGoals } from "../body-kinematics/prepareSelectHumanPostureGoals";
import { prepareReadPreparedLimbFrame } from "../prepared-track-sampling/prepareReadPreparedLimbFrame";
import { prepareReadPreparedScalar } from "../prepared-track-sampling/prepareReadPreparedScalar";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareHumanGoalTracks } from "./prepareHumanGoalTracks";

test("a planted carrier reads its own fingertip target before refitting the requested hand", async () => {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  let index: number = 0;
  let middle: number = 0;
  const posture: IAutoMovieMotionHumanPosture = {
    ...context.entry.posture,
    limbs: {
      leftArm: {
        on: "rightFoot", planted: true, seed: { swivel: 0, branch: 0 },
        point: { x: 0.3, y: 1, z: 0.1 }, bend: { x: 0, y: 0, z: -1 },
      },
      rightLeg: {
        on: "rightIndexDistal", planted: true, seed: { swivel: 0, branch: 0 },
        point: { x: 0, y: -0.7, z: 0 }, bend: { x: 0, y: 0, z: 1 },
      },
    },
    digits: {
      rightIndex: {
        surface: "tip",
        get point(): IAutoMovieVector3 {
          ++index;
          return { x: -0.2, y: 0.8, z: 0.1 };
        },
      },
      rightMiddle: {
        surface: "tip",
        get point(): IAutoMovieVector3 {
          ++middle;
          return { x: -0.2, y: 0.8, z: 0.15 };
        },
      },
    },
  };
  const tracks = prepareHumanGoalTracks(context, [
    { type: "stop", time: 0, posture },
    { type: "stop", time: 1, posture },
  ], 0, 1, ["leftArm"]);
  assert.equal(tracks.length, 1);
  assert.ok(tracks[0]?.type === "limb" && tracks[0].limb === "leftArm");
  assert.equal(index, 2);
  assert.equal(middle, 0);

  // Both goals are plants. Refit them on the full pose after fitting every digit.
  const resolved = prepareResolveHumanPosture(body)(posture, { base: context.entry.pose });
  const clamped = body.projection(resolved.pose);
  const planted = prepareRefitHumanPosture(body)(clamped, posture.limbs, {});
  const read = prepareReadHumanGoalLimb(context, "leftArm", "rightFoot");
  const before = read(clamped);
  const expected = read(planted.pose);
  assert.ok(!vclose(before.position, expected.position, 1e-12) ||
    !qclose(before.rotation, expected.rotation, 1e-12));
  assert.equal(tracks[0].on, "rightFoot");
  const sample = prepareReadPreparedLimbFrame(tracks[0]);
  for (const time of [0, 1]) {
    const actual = sample(time);
    assert.ok(vclose(actual.position, expected.position, 1e-12));
    assert.ok(qclose(actual.rotation, expected.rotation, 1e-12));
  }
});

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
