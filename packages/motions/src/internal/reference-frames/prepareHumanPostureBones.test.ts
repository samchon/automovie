import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanPostureBones } from "./prepareHumanPostureBones";

describe("prepareHumanPostureBones", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const posture: IAutoMovieMotionHumanPosture = {
    ...context.entry.posture,
    joints: { ...context.entry.posture.joints, leftLowerArm: [35, 0, 0], spine: [10, 4, -6] },
  };
  const all = prepareHumanPostureBones(body)(posture);

  test("resolves a requested bone exactly as the whole body resolves it", () => {
    const some = prepareHumanPostureBones(body, ["leftHand", "head"])(posture);
    for (const bone of ["leftHand", "head"] as const) {
      const index: number = AutoMovieEngineBoneIndex[bone];
      assert.deepEqual(some[index]!.worldPosition, all[index]!.worldPosition);
      assert.deepEqual(some[index]!.worldRotation, all[index]!.worldRotation);
    }
  });
});
