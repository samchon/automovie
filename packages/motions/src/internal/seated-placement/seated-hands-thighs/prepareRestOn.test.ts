import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { prepareRestOn } from "./prepareRestOn";

describe("prepareRestOn", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry = motionActionContext(body, {}).entry;
  const bones = motionActionContext.prepareDisplay(body)(entry.posture).bones;
  const thigh = bones[AutoMovieEngineBoneIndex.leftUpperLeg]!;
  const knee = bones[AutoMovieEngineBoneIndex.leftLowerLeg]!;
  const toward = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(knee.worldPosition, thigh.worldPosition),
  );

  test("advances the palm goal distally along the thigh as slide increases", () => {
    const rest = prepareRestOn(body, "left", undefined);
    const atZero = rest(entry.posture, bones, 0);
    const atSlide = rest(entry.posture, bones, 0.06);
    const delta = AutoMovieEngineVector3.subtract(atSlide.point, atZero.point);
    const along: number = AutoMovieEngineVector3.dot(delta, toward);
    assert.ok(along > 0.04 && along < 0.08, `along=${along}`);
    // Quaternion must remain unit length.
    const q = atZero.rotation!;
    assert.ok(Math.abs(Math.hypot(q.x, q.y, q.z, q.w) - 1) < 1e-9);
  });
});
