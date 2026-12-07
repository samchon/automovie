import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { measureHumanArm } from "../body-measure/measureHumanArm";
import { measureHumanReferenceDistance } from "./measureHumanReferenceDistance";

describe("measureHumanReferenceDistance", async () => {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(await humanFixtureBody("m-average"), {});

  test("scales the stature and the hand by the share, keeping its sign", () => {
    assert.equal(measureHumanReferenceDistance(context, "stature", 0.5), 0.5 * context.body.measure.stature);
    assert.equal(measureHumanReferenceDistance(context, "hand", -2), -2 * context.body.measure.hand);
  });

  test("scales the arm's measured length, not a stored measure", () => {
    assert.equal(measureHumanReferenceDistance(context, "arm", 1.5), 1.5 * measureHumanArm(context.body));
  });

  test("gives zero for a zero share", () => {
    assert.equal(measureHumanReferenceDistance(context, "arm", 0), 0);
  });
});
