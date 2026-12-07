import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareHumanPostureBones } from "./prepareHumanPostureBones";
import { prepareHumanPostureLinkFrame } from "./prepareHumanPostureLinkFrame";

describe("prepareHumanPostureLinkFrame", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const posture: IAutoMovieMotionHumanPosture = {
    ...context.entry.posture,
    joints: { ...context.entry.posture.joints, leftLowerArm: [35, 0, 0], spine: [10, 4, -6] },
  };
  const all = prepareHumanPostureBones(body)(posture);

  test("reads a named link's world frame from its posed bone", () => {
    const index: number = AutoMovieEngineBoneIndex.leftLowerArm;
    assert.deepEqual(prepareHumanPostureLinkFrame(body, "leftLowerArm")(posture), {
      position: all[index]!.worldPosition,
      rotation: all[index]!.worldRotation,
    });
  });
});
