import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { entry } from "./entry";

describe("entry", async () => {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const bones = preparePoseBones(body)(context.entry.pose);

  for (const side of ["left", "right"] as const)
    test(`holds the ${side} hand where the entry pose places it, at every second`, () => {
      const hand = bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
      const read = entry(context, side);
      const goal = read(
        context.entry.posture,
        0,
      );
      assert.deepEqual(goal, {
        point: hand.worldPosition,
        rotation: hand.worldRotation,
        bend: bones[AutoMovieEngineBoneIndex[`${side}LowerArm`]]!.worldPosition,
      });
      assert.equal(read(context.entry.posture, 3), goal);
    });
});
