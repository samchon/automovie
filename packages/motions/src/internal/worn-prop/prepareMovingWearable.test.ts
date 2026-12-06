import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { testAffordance } from "../../../../../test/src/features/internal/fixtures/testAffordance";
import { motionActionContext } from "../../../../../test/src/features/internal/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { ORIGIN } from "../reference-frames/ORIGIN";
import { prepareMovingWearable } from "./prepareMovingWearable";
import { prepareWearablePlacement } from "./prepareWearablePlacement";

const CAP: IAutoMovieMotionHumanProp = {
  subject: "cap",
  frame: ORIGIN,
  points: {},
  affordances: [testAffordance("wear", "socket", { x: 0, y: 0.03, z: 0.01 })],
};

describe("prepareMovingWearable", () => {
  test("places the wearable on each call's posture, yaw and turn", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const moving = prepareMovingWearable(body, CAP, "crown");
    const { align, place, trunk } = prepareWearablePlacement(body, CAP, "crown");
    for (const yaw of [0, 120]) {
      const posture: IAutoMovieMotionHumanPosture = motionActionContext(body, {}, { yaw }).entry.posture;
      const at = trunk(posture);
      for (const turn of [0, 45])
        assert.deepStrictEqual(moving(posture, turn), place(at, align(at, posture.yaw), turn));
    }
  });
});
