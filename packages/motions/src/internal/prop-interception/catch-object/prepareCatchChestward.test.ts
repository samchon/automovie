import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanTrunkRegion } from "../../trunk-pose/prepareHumanTrunkRegion";

import { prepareCatchChestward } from "./prepareCatchChestward";

/** The difference of two points. */
function minus(a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

/** Whether two points agree to within rounding. */
function near(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 1e-9;
}

describe("prepareCatchChestward", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const radius: number = 0.11;
  // Palms a forearm and half a hand ahead of shoulders at the chest's mid-depth.
  const palms: number = m.forearm + m.hand / 2 - m.chestDepth / 2;
  const sternum = prepareHumanTrunkRegion({ body, region: "sternum" });

  for (const yaw of [0, 90, -35]) {
    const posture: IAutoMovieMotionHumanPosture = {
      root: { x: 0.5, y: 1, z: -2 },
      yaw,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {},
    };
    const { point, normal } = sternum(posture);

    test(`holds a two-handed ball the palms' reach before the sternum at yaw ${yaw}`, () => {
      const two: IAutoMovieVector3 = prepareCatchChestward(body, ["left", "right"], radius)(posture);
      assert.ok(
        near(two, {
          x: point.x + normal.x * palms,
          y: point.y + normal.y * palms,
          z: point.z + normal.z * palms,
        }),
      );
    });

    test(`holds a one-handed ball a radius farther out, before that hand's shoulder, at yaw ${yaw}`, () => {
      const two: IAutoMovieVector3 = prepareCatchChestward(body, ["left", "right"], radius)(posture);
      const left: IAutoMovieVector3 = prepareCatchChestward(body, ["left"], radius)(posture);
      const right: IAutoMovieVector3 = prepareCatchChestward(body, ["right"], radius)(posture);
      const middle: IAutoMovieVector3 = {
        x: (left.x + right.x) / 2,
        y: (left.y + right.y) / 2,
        z: (left.z + right.z) / 2,
      };
      assert.ok(
        near(minus(middle, two), {
          x: normal.x * radius,
          y: normal.y * radius,
          z: normal.z * radius,
        }),
      );
      const across: IAutoMovieVector3 = minus(left, right);
      assert.ok(Math.abs(Math.hypot(across.x, across.y, across.z) - 2 * m.shoulderHalfWidth) < 1e-9);
      assert.ok(Math.abs(across.y) < 1e-9);
    });
  }
});
