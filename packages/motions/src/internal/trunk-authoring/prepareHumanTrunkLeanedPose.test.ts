import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { motionHumanBody } from "../../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { prepareHumanTrunkPoseAbout } from "../trunk-pose/prepareHumanTrunkPoseAbout";
import type { IAuthoredHumanTrunkLean } from "./IAuthoredHumanTrunkLean";
import { prepareHumanTrunkLeanedPose } from "./prepareHumanTrunkLeanedPose";

const context = motionActionContext(motionHumanBody("m-average"), {});
const pivot = { x: 0, y: 0, z: 0 };
const posture = context.entry.posture;

test("keeps the posture at no weight", () => {
  const props = { angle: 10, shift: 0.05, share: "hips" } as unknown as IAuthoredHumanTrunkLean;
  assert.equal(prepareHumanTrunkLeanedPose(context, props, pivot)(posture, 0.3, 0), posture);
});

test("tips the whole body about the ankles by the weighted angle split along the azimuth", () => {
  const props = { angle: 10, shift: 0, share: "ankles" } as unknown as IAuthoredHumanTrunkLean;
  const azimuth: number = Math.PI / 6;
  assert.deepEqual(
    prepareHumanTrunkLeanedPose(context, props, pivot)(posture, azimuth, 0.5),
    prepareHumanTrunkPoseAbout()(posture, pivot, { pitch: 5 * Math.cos(azimuth), roll: -5 * Math.sin(azimuth) }),
  );
});
