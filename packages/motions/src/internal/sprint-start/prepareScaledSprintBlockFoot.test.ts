import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareScaledSprintBlockFoot } from "./prepareScaledSprintBlockFoot";

describe("prepareScaledSprintBlockFoot", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const identityWorld = (p: IAutoMovieVector3): IAutoMovieVector3 => p;

  test("moves the block foot placement back along -Z by exactly the increase in behind distance", () => {
    const place = prepareScaledSprintBlockFoot(body, 0, identityWorld, "left", 45);
    const front = place(0.4);
    const rear = place(0.75);
    assert.ok(Math.abs(front.ankle.x - rear.ankle.x) < 1e-12);
    assert.ok(Math.abs(front.ankle.y - rear.ankle.y) < 1e-12);
    assert.ok(Math.abs(front.ankle.z - rear.ankle.z - 0.35) < 1e-12);
    // Mirrors lateral rest x across left and right hips.
    const right = prepareScaledSprintBlockFoot(body, 0, identityWorld, "right", 45)(0.4);
    assert.ok(
      Math.sign(front.ankle.x) === Math.sign(body.rest[AutoMovieEngineBoneIndex.leftUpperLeg]!.x),
    );
    assert.ok(Math.abs(front.ankle.x + right.ankle.x) < 1e-4);
  });
});
