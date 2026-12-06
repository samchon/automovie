import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { testAffordance } from "../../../../../tooling/test-runner/src/support/motions/testAffordance";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ORIGIN } from "../reference-frames/ORIGIN";
import type { IWearableSite } from "./prepare-wearable-site/IWearableSite";
import { prepareWearablePlacement } from "./prepareWearablePlacement";
import { prepareWearableSite } from "./prepareWearableSite";

const CAP: IAutoMovieMotionHumanProp = {
  subject: "cap",
  frame: ORIGIN,
  points: {},
  affordances: [testAffordance("wear", "socket", { x: 0, y: 0.03, z: 0.01 })],
};

describe("prepareWearableSite", () => {
  test("turns the wearable about its posture's region at each turn", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const { align, place, trunk } = prepareWearablePlacement(body, CAP, "crown");
    for (const yaw of [0, 120]) {
      const posture: IAutoMovieMotionHumanPosture = motionActionContext(body, {}, { yaw }).entry.posture;
      const site: IWearableSite = prepareWearableSite(body, CAP, "crown")(posture);
      const at = trunk(posture);
      for (const turn of [0, 45, 200])
        assert.deepStrictEqual(site.frame(turn), place(at, align(at, posture.yaw), turn));
    }
  });

  test("hands out a fresh copy of the region's point", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const posture: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
    const site: IWearableSite = prepareWearableSite(body, CAP, "crown")(posture);
    const point: IAutoMovieVector3 = site.point();
    assert.deepStrictEqual(point, prepareWearablePlacement(body, CAP, "crown").trunk(posture).point);
    point.x += 1;
    assert.notDeepStrictEqual(site.point(), point);
  });
});
