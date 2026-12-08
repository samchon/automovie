import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanTarget,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionVariationSource } from "../test/motions/motionVariationSource";
import { HUMAN_TARGET_GRID_NUDGE } from "../target-grid/HUMAN_TARGET_GRID_NUDGE";
import { HUMAN_VARIATION_PLACE_DISTANCES } from "./HUMAN_VARIATION_PLACE_DISTANCES";
import { HUMAN_VARIATION_SPREADS } from "./HUMAN_VARIATION_SPREADS";
import { humanVariationDrawQuantity } from "./humanVariationDrawQuantity";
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

  /**
   * Across every range from the nearest named distance to the farthest, the
   * room shrinks toward each cell's edge. Wherever it binds, a novice and an
   * elite on one seed keep the ratio of their intent spreads on every axis.
   */
  test("keeps the novice-to-elite ratio of the offset however tight the room", () => {
    const novice = motionVariationSource({ seed: "place-room", skill: 0 });
    const elite = motionVariationSource({ seed: "place-room", skill: 1 });
    const ratio: number =
      humanVariationDrawQuantity(novice, "path", HUMAN_VARIATION_SPREADS.place) /
      humanVariationDrawQuantity(elite, "path", HUMAN_VARIATION_SPREADS.place);
    const wide = prepareVaryHumanVariationPlace(novice, "place", body, "right");
    const narrow = prepareVaryHumanVariationPlace(elite, "place", body, "right");
    const low: number = Math.min(...HUMAN_VARIATION_PLACE_DISTANCES);
    const high: number = Math.max(...HUMAN_VARIATION_PLACE_DISTANCES);
    const steps: number = 200;
    for (let i: number = 0; i <= steps; ++i) {
      const at: IAutoMovieMotionHumanTarget.IDefault = {
        ...record,
        range: low + ((high - low) * i) / steps,
      };
      const a = wide(at);
      const b = narrow(at);
      for (const key of ["height", "range", "lateral"] as const)
        assert.ok(
          Math.abs(a[key]! - at[key]! - ratio * (b[key]! - at[key]!)) <= 1e-12,
          `range ${at.range}: ${key} ${a[key]! - at[key]!} against ${ratio} x ${b[key]! - at[key]!}`,
        );
    }
  });
});
