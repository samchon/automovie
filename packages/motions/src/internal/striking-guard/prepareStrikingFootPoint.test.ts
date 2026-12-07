import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanFootPoint } from "../dance-choreography/prepareHumanFootPoint";
import { prepareStrikingFootPoint } from "./prepareStrikingFootPoint";

describe("prepareStrikingFootPoint", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const pointFoot = prepareStrikingFootPoint(body, "right");
  const toeAt = prepareHumanFootPoint(body, "right", "toe")();
  const base: IAutoMovieMotionHumanFoot.IPlacement = {
    ankle: { x: 0.1, y: 0.25, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };

  test("returns the placement unchanged by reference when bump is zero or negative", () => {
    assert.equal(pointFoot(base, 0), base);
    assert.equal(pointFoot(base, -0.5), base);
  });

  test("pitches toes down while raising the ankle so toe clearance never drops below base toe height", () => {
    const baseToeY: number = toeAt(base).y;
    const pointed = pointFoot(base, 1);
    assert.ok(pointed.ankle.y > base.ankle.y);
    const pointedToeY: number = toeAt(pointed).y;
    assert.ok(Math.abs(pointedToeY - baseToeY) < 1e-9, `toeY ${pointedToeY} vs ${baseToeY}`);
  });
});
