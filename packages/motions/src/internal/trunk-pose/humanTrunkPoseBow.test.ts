import { AutoMovieEngineBoneIndex, AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { throwsError } from "../../../../../tooling/test-runner/src/support/throwsError";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { humanTrunkPoseBow } from "./humanTrunkPoseBow";

describe("humanTrunkPoseBow", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = {
    root: { x: 1, y: 0.9, z: 2 },
    yaw: 90,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  const hip = (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      posture.root,
      AutoMovieEngineQuaternion.rotateVector(humanPostureHeading(posture), body.rest[AutoMovieEngineBoneIndex.hips]!),
    );

  test("writes the peak pitch times the clamped weight on the root and the trunk, the hips still", () => {
    const bow: IAutoMovieMotionHumanPrimitive = humanTrunkPoseBow(
      { body, standing, peak: 40, start: 0, end: 2, weight: (seconds: number): number => seconds },
      null,
    );
    // Weight 0.5 gives half the peak; weight 2 clamps to 1, the whole peak.
    assert.equal(bow.write(standing, 0.5).pitch, 20);
    const full: IAutoMovieMotionHumanPosture = bow.write(standing, 2);
    assert.equal(full.pitch, 40);
    assert.ok(vclose(hip(full), hip(standing), 1e-12));
    assert.deepEqual([...bow.channels], ["root", "trunk"]);
  });

  test("refuses a peak that is not positive", () => {
    for (const peak of [0, -10])
      assert.ok(
        throwsError(
          (): unknown =>
            humanTrunkPoseBow({ body, standing, peak, start: 0, end: 1, weight: (): number => 1 }, null),
          "A bow's peak pitch is positive",
        ),
        String(peak),
      );
  });
});
