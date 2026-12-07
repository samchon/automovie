import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { standingPerformanceState } from "../../../../../../test/src/support/motions/standingPerformanceState";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { carried } from "./carried";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

describe("place-human-simulation-colliders/carried", async () => {
  const hat: IAutoMovieMotionHumanProp = {
    subject: "hat",
    fixed: false,
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
    points: {},
    worn: { subject: "actor", bone: "head", offset: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY } },
  };
  const cup: IAutoMovieMotionHumanProp = {
    subject: "cup",
    fixed: false,
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
    points: {},
  };
  const { state } = await standingPerformanceState([hat, cup]);
  state.props.find(({ prop }) => prop.subject === "cup")!.grips = [
    { subject: "actor", side: "right", start: 0.5, end: 1.5, offset: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY } },
  ];

  test("returns true when worn by a simulated subject regardless of clock window", () => {
    assert.equal(carried(state, hat, ["actor"], { start: 10, count: 5, rate: 10 }), true);
    assert.equal(carried(state, hat, ["other"], { start: 0, count: 5, rate: 10 }), false);
  });

  test("checks grip window overlap with [start, start + count / rate] for the listed subjects", () => {
    // Window [0.0, 0.4] ends before grip [0.5, 1.5].
    assert.equal(carried(state, cup, ["actor"], { start: 0, count: 4, rate: 10 }), false);
    // Window [0.4, 0.6] overlaps grip [0.5, 1.5].
    assert.equal(carried(state, cup, ["actor"], { start: 0.4, count: 2, rate: 10 }), true);
    // Overlapping window for another subject returns false.
    assert.equal(carried(state, cup, ["other"], { start: 0.4, count: 2, rate: 10 }), false);
  });
});
