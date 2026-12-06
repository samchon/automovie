import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieResolvedBone } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { prepareEntered } from "./prepareEntered";

describe("seated-hands-thighs/prepareEntered", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry = motionActionContext(body, {}).entry;
  const bones = motionActionContext.prepareDisplay(body)(entry.posture).bones;

  test("measures the palm's signed projection along the thigh axis from the thigh front region", () => {
    const slideOf = prepareEntered(body, "left");
    const baseline: number = slideOf(bones);
    const thigh = bones[AutoMovieEngineBoneIndex.leftUpperLeg]!;
    const knee = bones[AutoMovieEngineBoneIndex.leftLowerLeg]!;
    const toward = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(knee.worldPosition, thigh.worldPosition),
    );
    // Shifting the left hand along the thigh axis by +0.08 m increases slide by exactly +0.08 m.
    const shifted: (IAutoMovieResolvedBone | undefined)[] = [...bones];
    const hand = bones[AutoMovieEngineBoneIndex.leftHand]!;
    shifted[AutoMovieEngineBoneIndex.leftHand] = {
      ...hand,
      worldPosition: AutoMovieEngineVector3.addScaled(hand.worldPosition, toward, 0.08),
    };
    const after: number = slideOf(shifted);
    assert.ok(Math.abs(after - baseline - 0.08) < 1e-12, `delta=${after - baseline}`);
  });
});
