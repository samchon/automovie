import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanTrunkPoseFlexionLimit } from "./humanTrunkPoseFlexionLimit";
import { prepareHumanTrunkPoseKneeAngles } from "./prepareHumanTrunkPoseKneeAngles";

const footLimit: number = humanTrunkPoseFlexionLimit(AutoMovieEngineDefaultHumanoidRom.leftFoot);
const hipRange: number = humanTrunkPoseFlexionLimit(AutoMovieEngineDefaultHumanoidRom.leftUpperLeg);

test("tilts the shank by the ankle's dorsiflexion plus the heel and the thigh by the rest of the knee", () => {
  const angles = prepareHumanTrunkPoseKneeAngles(10, "depth")(50, 5);
  assert.deepEqual(angles, { dorsiflexion: Math.min(10, footLimit), shankTilt: Math.min(10, footLimit) + 5, thighTilt: 50 - Math.min(10, footLimit) - 5, hipRange });
});

test("limits the dorsiflexion to the ankle's range", () => {
  assert.equal(prepareHumanTrunkPoseKneeAngles(1000, "depth")(0, 0).dorsiflexion, footLimit);
});

test("refuses a knee whose thigh tilt reaches the hip's range, open at the maximum the heels allow", () => {
  const angles = prepareHumanTrunkPoseKneeAngles(10, "depth");
  const shank: number = Math.min(10, footLimit);
  const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () => angles(hipRange + shank, 0));
  assert.equal(refusal?.axis, "depth");
  assert.deepEqual(refusal?.feasible, { kind: "range", minimum: 0, maximum: hipRange + shank, unit: "degrees", open: "maximum" });
  angles(hipRange + shank - 1e-9, 0);
});
