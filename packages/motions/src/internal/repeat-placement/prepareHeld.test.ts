import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { qclose } from "../../../../../test/src/support/numeric/qclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareHeld } from "./prepareHeld";

describe("prepareHeld", () => {
  test("returns an existing limb goal verbatim or derives point, rotation, and elbow bend from the posed bones", async () => {
    const body = await humanFixtureBody("m-average");
    const ctx = motionActionContext(body, {});
    const readRight = prepareHeld(ctx, "right");

    const explicitGoal = {
      point: { x: -0.2, y: 1.1, z: 0.3 },
      bend: { x: -0.4, y: 0, z: -0.2 },
    };
    assert.equal(
      readRight({ ...ctx.entry.posture, limbs: { rightArm: explicitGoal } }),
      explicitGoal,
    );

    const derived = readRight({ ...ctx.entry.posture, limbs: {} });
    const bones = preparePoseBones(body, ["rightHand", "rightLowerArm"])(
      ctx.entry.pose,
    );
    assert.ok(
      vclose(
        derived.point,
        bones[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
        1e-9,
      ),
    );
    assert.ok(
      qclose(
        derived.rotation!,
        bones[AutoMovieEngineBoneIndex.rightHand]!.worldRotation,
        1e-9,
      ),
    );
  });
});
