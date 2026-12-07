import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanTarget,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionVariationSource } from "../../../../../test/src/support/motions/motionVariationSource";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { HUMAN_TARGET_GRID_NUDGE } from "../target-grid/HUMAN_TARGET_GRID_NUDGE";
import { prepareVaryHumanVariationPlace } from "./prepareVaryHumanVariationPlace";

describe("prepareVaryHumanVariationPlace", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const record: IAutoMovieMotionHumanTarget.IDefault = {
    height: 0.6,
    range: 0.7,
    lateral: 0.3,
    facing: "performer",
  };

  test("returns the input record unchanged by reference when no variation source is given", () => {
    const vary = prepareVaryHumanVariationPlace(undefined, "place", body, "right");
    assert.equal(vary(record), record);
  });

  test("keeps a floor-height place on the floor and bounds every axis within the nudge cap", () => {
    const arm: number = body.measure.upperArm + body.measure.forearm;
    const source = motionVariationSource({ seed: "place-seed", index: 1 });
    const vary = prepareVaryHumanVariationPlace(source, "reach", body, "left");

    // Floor height = 0 has zero vertical room, so height must remain 0.
    const floor = vary({ ...record, height: 0 });
    assert.equal(floor.height, 0);
    assert.equal(floor.facing, record.facing);

    // Mid-air record shifts within HUMAN_TARGET_GRID_NUDGE arm-lengths per axis.
    const air = vary(record, {
      distance: 0.5,
      duration: 0.4,
      direction: { out: 0, up: 0, forward: 1 },
    });
    const dHeightArm: number = Math.abs((air.height - record.height) * body.measure.stature) / arm;
    const dRangeArm: number = Math.abs(air.range - record.range);
    const dLatArm: number =
      Math.abs(((air.lateral ?? 0) - (record.lateral ?? 0)) * body.measure.shoulderHalfWidth) / arm;
    assert.ok(dHeightArm <= HUMAN_TARGET_GRID_NUDGE + 1e-12);
    assert.ok(dRangeArm <= HUMAN_TARGET_GRID_NUDGE + 1e-12);
    assert.ok(dLatArm <= HUMAN_TARGET_GRID_NUDGE + 1e-12);
  });
});
