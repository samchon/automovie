import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { standingPerformanceState } from "../../../../../test/src/support/motions/standingPerformanceState";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { beginHumanTether } from "./beginHumanTether";

describe("beginHumanTether", async () => {
  const tracked: IAutoMovieMotionHumanProp = {
    subject: "reel",
    fixed: true,
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: {},
    tracks: [{ articulation: "crank", start: 0, travel: (t: number): number => t }],
  };
  const { state } = await standingPerformanceState([tracked]);

  test("returns Infinity for a free line and -Infinity for a tracked driven line", () => {
    assert.equal(
      beginHumanTether(state, {
        id: "free-line",
        from: "tip",
        to: { prop: "lure", point: "eye" },
        length: { kind: "free", metres: 2 },
      }),
      Infinity,
    );
    assert.equal(
      beginHumanTether(state, {
        id: "driven-line",
        from: "tip",
        to: { prop: "lure", point: "eye" },
        length: { kind: "driven", metres: 4, articulation: { prop: "reel", point: "crank" }, per: 0.01 },
      }),
      -Infinity,
    );
  });
});
