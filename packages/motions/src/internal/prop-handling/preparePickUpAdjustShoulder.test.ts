import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanTrunkResolve } from "../trunk-pose/prepareHumanTrunkResolve";
import { preparePickUpAdjustShoulder } from "./preparePickUpAdjustShoulder";

describe("preparePickUpAdjustShoulder", () => {
  test("reads the requested side's upper-arm joint world position and rotates the left-right shoulder offset under posture yaw and translation", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext<object> =
      motionActionContext(body, {});
    const trunk = prepareHumanTrunkResolve(body, [
      "leftUpperArm",
      "rightUpperArm",
    ]);
    const leftShoulder = preparePickUpAdjustShoulder("left", trunk);
    const rightShoulder = preparePickUpAdjustShoulder("right", trunk);

    const standing: IAutoMovieMotionHumanPosture = context.entry.posture;
    const baseSpan: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      rightShoulder(standing),
      leftShoulder(standing),
    );

    const shift: IAutoMovieVector3 = { x: 1.2, y: -0.1, z: -0.7 };
    const turned: IAutoMovieMotionHumanPosture = {
      ...standing,
      root: AutoMovieEngineVector3.add(standing.root, shift),
      yaw: standing.yaw + 90,
    };
    const turnedSpan: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      rightShoulder(turned),
      leftShoulder(turned),
    );
    const expectedSpan: IAutoMovieVector3 =
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
        baseSpan,
      );
    assert.ok(vclose(turnedSpan, expectedSpan, 1e-9));

    const midStanding: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(leftShoulder(standing), rightShoulder(standing)),
      0.5,
    );
    const midTurned: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(leftShoulder(turned), rightShoulder(turned)),
      0.5,
    );
    assert.ok(
      vclose(
        { x: midTurned.y - midStanding.y, y: 0, z: 0 },
        { x: shift.y, y: 0, z: 0 },
        1e-9,
      ),
    );
  });
});
