import { AutoMovieEngineBoneIndex, AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionInfluence,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareHumanTrunkPoseCrouch } from "../trunk-pose/prepareHumanTrunkPoseCrouch";
import { prepareHumanTrunkCrouchLowering } from "./prepareHumanTrunkCrouchLowering";

describe("prepareHumanTrunkCrouchLowering", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
  const hipsHeight = (posture: IAutoMovieMotionHumanPosture): number => {
    const hips: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      posture.root,
      AutoMovieEngineQuaternion.rotateVector(humanPostureHeading(posture), body.rest[AutoMovieEngineBoneIndex.hips]!),
    );
    return hips.y;
  };
  const influence: IAutoMovieMotionInfluence = { start: 1, end: 3, rise: 1, fall: 1, peak: 1 };
  const lowering = prepareHumanTrunkCrouchLowering(
    influence,
    prepareHumanTrunkPoseCrouch({ body, standing, depth: 0.2, pitch: 0 }, null),
  );

  test("sinks the hips by the full depth on the plateau and half of it midway through the rise", () => {
    const top: number = hipsHeight(standing);
    // The influence's weight is the minimum-jerk share, one half at u = 0.5.
    assert.ok(nclose(top - hipsHeight(lowering(standing, 2)), 0.2, 1e-9));
    assert.ok(nclose(top - hipsHeight(lowering(standing, 1.5)), 0.1, 1e-9));
  });

  test("leaves the hips standing outside the influence window", () => {
    const top: number = hipsHeight(standing);
    for (const t of [0, 0.999, 3, 4]) assert.ok(nclose(hipsHeight(lowering(standing, t)), top, 1e-9));
  });

  test("reads the same posture at a second however often and in whatever order it is read", () => {
    const seconds: readonly number[] = [2.5, 1.2, 2.5, 1.7, 1.2];
    const first = seconds.map((t: number) => lowering(standing, t));
    const again = [...seconds].reverse().map((t: number) => lowering(standing, t)).reverse();
    assert.deepEqual(again, first);
  });
});
