import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { standingPerformanceState } from "../../../../../test/src/support/motions/standingPerformanceState";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareBeginHumanTether } from "./prepareBeginHumanTether";

describe("prepareBeginHumanTether", async () => {
  const trackedReel: IAutoMovieMotionHumanProp = {
    subject: "tracked-reel",
    fixed: true,
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: {},
    tracks: [{ articulation: "crank", start: 0, travel: (t: number): number => t * 90 }],
  };
  const quietReel: IAutoMovieMotionHumanProp = {
    subject: "quiet-reel",
    fixed: true,
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: {},
  };
  const { state } = await standingPerformanceState([trackedReel, quietReel]);

  test("returns -Infinity when the prop supplies a track for the articulation", () => {
    assert.equal(prepareBeginHumanTether(state, trackedReel, "crank")(), -Infinity);
  });

  test("returns Infinity when no track or segment drive moves the articulation", () => {
    assert.equal(prepareBeginHumanTether(state, quietReel, "crank")(), Infinity);
  });
});
