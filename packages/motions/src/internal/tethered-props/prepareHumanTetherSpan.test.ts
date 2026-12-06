import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { standingPerformanceState } from "../../../../../test/src/support/motions/standingPerformanceState";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanTetherSpan } from "./prepareHumanTetherSpan";

function socket(id: string, x: number, y: number, z: number): IAutoMovieAffordance {
  return {
    id,
    kind: "socket",
    frame: {
      translation: { x, y, z },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
  };
}

describe("prepareHumanTetherSpan", async () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const rod: IAutoMovieMotionHumanProp = {
    subject: "rod",
    fixed: true,
    frame: { position: { x: 0, y: 1, z: 0 }, rotation: identity },
    points: {},
    affordances: [socket("tip", 0, 0, 0)],
    tethers: [
      {
        id: "slack",
        from: "tip",
        to: { prop: "lure", point: "eye" },
        length: { kind: "free", metres: 3 },
      },
      {
        id: "tight",
        from: "tip",
        to: { prop: "lure", point: "eye" },
        length: { kind: "free", metres: 2 },
      },
    ],
  };
  const lure: IAutoMovieMotionHumanProp = {
    subject: "lure",
    fixed: true,
    frame: { position: { x: 2, y: 1, z: 0 }, rotation: identity },
    points: {},
    affordances: [socket("eye", 0, 0, 0)],
  };
  const { state } = await standingPerformanceState([rod, lure]);

  test("reports a taut straight two-point span when distance meets length, and a sagging catenary when slack", () => {
    const tight = prepareHumanTetherSpan(state, "rod", "tight")(0.5);
    assert.equal(tight.taut, true);
    assert.equal(tight.length, 2);
    assert.equal(tight.points.length, 2);
    assert.deepEqual(tight.from, { x: 0, y: 1, z: 0 });
    assert.deepEqual(tight.to, { x: 2, y: 1, z: 0 });

    const slack = prepareHumanTetherSpan(state, "rod", "slack")(0.5);
    assert.equal(slack.taut, false);
    assert.equal(slack.length, 3);
    assert.ok(slack.points.length > 2);
    // Midpoint of a horizontal slack catenary sags strictly below y = 1.
    const mid = slack.points[Math.floor(slack.points.length / 2)]!;
    assert.ok(mid.y < 1);
  });

  test("refuses an unknown tether id on the tether axis", () => {
    assert.throws(
      () => prepareHumanTetherSpan(state, "rod", "missing"),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.axis === "tether" &&
        error.value === "missing",
    );
  });
});
