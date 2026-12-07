import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { prepareHumanPostureBones } from "../reference-frames/prepareHumanPostureBones";
import { prepareElbow } from "./prepareElbow";

describe("prepareElbow", () => {
  test("resolves the world elbow position for the given arm goal on left and right sides", async () => {
    const body = await humanFixtureBody("m-average");
    const ctx = motionActionContext(body, {});
    const goal = {
      point: { x: -0.25, y: 1.05, z: 0.32 },
      bend: { x: -0.35, y: 0, z: -0.25 },
    };

    const elbow = prepareElbow(ctx, "right")(ctx.entry.posture, goal);
    const reference = prepareHumanPostureBones(body, ["rightLowerArm"])({
      ...ctx.entry.posture,
      limbs: { ...ctx.entry.posture.limbs, rightArm: goal },
    })[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition;

    assert.ok(vclose(elbow, reference, 1e-12));
  });
});
