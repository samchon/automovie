import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePickUpPostureShoulder } from "../prop-handling/preparePickUpPostureShoulder";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { pickUpPostureLeaned } from "./pickUpPostureLeaned";

test("an upright seated reach survives overshoot at full lean", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext<object> =
    motionActionContext(body, {}, { base: { kind: "seated" } });
  const from: IAutoMovieVector3 = preparePickUpPostureShoulder(context, "right")(context.entry.posture);
  const near: ReturnType<typeof pickUpPostureLeaned> = pickUpPostureLeaned(
    context, "right", { ...from, z: from.z + 0.01 }, 0.02,
  );
  assert.ok(near.success);
  assert.equal(near.value.posture, context.entry.posture);
  assert.equal(pickUpPostureLeaned(context, "right", { ...from, z: from.z + 10 }).success, false);
});
