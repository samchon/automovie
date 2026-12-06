import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanPostureBones } from "./prepareHumanPostureBones";
import { prepareHumanFrameShoulder } from "./prepareHumanFrameShoulder";

describe("prepareHumanFrameShoulder", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const posture: IAutoMovieMotionHumanPosture = {
    ...context.entry.posture,
    joints: { ...context.entry.posture.joints, leftLowerArm: [35, 0, 0], spine: [10, 4, -6] },
  };
  const all = prepareHumanPostureBones(body)(posture);

  test("places a shoulder at its upper arm's origin with the chest's axes", () => {
    for (const [side, arm] of [["left", "leftUpperArm"], ["right", "rightUpperArm"]] as const)
      assert.deepEqual(prepareHumanFrameShoulder(context, side)(posture), {
        position: all[AutoMovieEngineBoneIndex[arm]]!.worldPosition,
        rotation: all[AutoMovieEngineBoneIndex.chest]!.worldRotation,
      });
  });
});
