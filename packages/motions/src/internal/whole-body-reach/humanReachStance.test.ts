import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { preparePickUpPostureShoulder } from "../prop-handling/preparePickUpPostureShoulder";
import { humanReachStance } from "./humanReachStance";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

describe("humanReachStance", async () => {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const rightHand = body.rest[AutoMovieEngineBoneIndex.rightHand]!;
  const rightShoulder = body.rest[AutoMovieEngineBoneIndex.rightUpperArm]!;

  test("returns null when the entry posture already reaches every stop", () => {
    const closeStop = {
      x: rightShoulder.x,
      y: rightShoulder.y - 0.15,
      z: rightShoulder.z + 0.25,
    };
    assert.equal(humanReachStance(context, "right", IDENTITY, [closeStop]), null);
  });

  test("adjusts stance when a stop lies below standing arm reach near the floor", () => {
    const lowStop = {
      x: rightHand.x,
      y: 0.15,
      z: rightShoulder.z + 0.3,
    };
    const stance = humanReachStance(context, "right", IDENTITY, [lowStop]);
    const shoulderOf = preparePickUpPostureShoulder(context, "right");
    assert.ok(stance !== null);
    assert.ok(shoulderOf(stance.posture).y < shoulderOf(context.entry.posture).y);
  });
});
