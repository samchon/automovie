import type { IAutoMovieMotionHumanTrunk } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readHumanTrunkLeanKey } from "./readHumanTrunkLeanKey";

describe("readHumanTrunkLeanKey", () => {
  const lean = (extra: Partial<IAutoMovieMotionHumanTrunk.IWithinLean>): IAutoMovieMotionHumanTrunk.IWithinLean => ({
    goal: { effector: { type: "hand", side: "left" }, target: { type: "world", transform: { position: { x: 0, y: 1, z: 0.5 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } },
    start: 0,
    time: 1,
    end: 4,
    ...extra,
  });

  test("reads the goal until readEnd, else holdEnd, else end", () => {
    assert.equal(readHumanTrunkLeanKey(lean({ readEnd: 2, holdEnd: 3 })), 2);
    assert.equal(readHumanTrunkLeanKey(lean({ holdEnd: 3 })), 3);
    assert.equal(readHumanTrunkLeanKey(lean({})), 4);
  });
});
