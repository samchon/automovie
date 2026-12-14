import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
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

  test("keeps resting fingertips clear of the sagittal midline when raised knees pull reach inward", () => {
    const crouched = {
      ...entry.posture,
      joints: {
        ...entry.posture.joints,
        leftUpperLeg: [105, -4, 0] as const,
        rightUpperLeg: [105, -4, 0] as const,
        leftLowerLeg: [115, 0, 0] as const,
        rightLowerLeg: [115, 0, 0] as const,
      },
    };
    const crouchedBones = motionActionContext.prepareDisplay(body)(crouched).bones;
    const leftRest = prepareRestOn(body, "left", undefined)(crouched, crouchedBones, 0);
    const rightRest = prepareRestOn(body, "right", undefined)(crouched, crouchedBones, 0);
    const resolved = motionActionContext.prepareDisplay(body)({
      ...crouched,
      limbs: { leftArm: leftRest, rightArm: rightRest },
    }).bones;
    const leftTip = resolved[AutoMovieEngineBoneIndex.leftIndexDistal]!.worldPosition;
    const rightTip = resolved[AutoMovieEngineBoneIndex.rightIndexDistal]!.worldPosition;
    assert.ok(leftTip.x > 0.01, `leftIndexDistal crossed midline: x=${leftTip.x}`);
    assert.ok(rightTip.x < -0.01, `rightIndexDistal crossed midline: x=${rightTip.x}`);
  });
});
