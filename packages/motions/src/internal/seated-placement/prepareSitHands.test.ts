import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareSeatedFlatHand } from "./prepareSeatedFlatHand";
import { prepareSitHands } from "./prepareSitHands";

describe("prepareSitHands", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const base = motionActionContext(body, {}).entry.posture;
  const shape = prepareSitHands(body);

  test("keeps posture unchanged at zero progress on both sides", () => {
    assert.equal(shape(base, () => 0), base);
  });

  test("blends each side independently toward its seated flat hand", () => {
    const leftOnly = shape(base, (side) => (side === "left" ? 1 : 0));
    const expectedLeft = prepareSeatedFlatHand(body, "left")(base, 1);
    assert.deepEqual(leftOnly.joints, expectedLeft.joints);
    // Right-side progress of 0 leaves right thumb untouched.
    assert.equal(leftOnly.joints.rightThumbMetacarpal, base.joints.rightThumbMetacarpal);
  });
});
