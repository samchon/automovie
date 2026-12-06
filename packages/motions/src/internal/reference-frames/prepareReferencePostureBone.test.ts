import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanPostureBones } from "./prepareHumanPostureBones";
import { prepareReferencePostureBone } from "./prepareReferencePostureBone";

describe("prepareReferencePostureBone", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
  const posture: IAutoMovieMotionHumanPosture = { ...entry, joints: { ...entry.joints, rightUpperArm: [20, 30, 0] } };

  test("resolves the named bone as the whole body resolves it", () => {
    const whole = prepareHumanPostureBones(body)(posture)[AutoMovieEngineBoneIndex.rightHand]!;
    const bone = prepareReferencePostureBone(body, "rightHand")(posture);
    assert.equal(bone.bone, "rightHand");
    assert.deepEqual(bone.worldPosition, whole.worldPosition);
    assert.deepEqual(bone.worldRotation, whole.worldRotation);
  });
});
