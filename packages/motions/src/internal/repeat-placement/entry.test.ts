import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreBoneIndex } from "@automovie/core";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { entry } from "./entry";

describe("entry", async () => {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const bones = preparePoseBones(body)(context.entry.pose);

  for (const side of ["left", "right"] as const)
    test(`holds the ${side} hand where the entry pose places it, at every second`, () => {
      const hand = bones[AutoMovieCoreBoneIndex[`${side}Hand`]]!;
      const read = entry(context, side);
      const goal = read(
        context.entry.posture,
        0,
      );
      assert.deepEqual(goal, {
        point: hand.worldPosition,
        rotation: hand.worldRotation,
        bend: bones[AutoMovieCoreBoneIndex[`${side}LowerArm`]]!.worldPosition,
      });
      assert.equal(read(context.entry.posture, 3), goal);
    });
});
