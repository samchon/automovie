import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanDrinkingArm } from "@automovie/interface";


import { humanDrinkingLeanMisses } from "./humanDrinkingLeanMisses";

function arm(tilt: number, flexion: number = 40): IAutoMovieMotionHumanDrinkingArm.IArm {
  return { tilt, flexion, abduction: 20, room: 30, twist: 0 };
}

describe("humanDrinkingLeanMisses", () => {
  test("keeps the least miss among the arms that drink", () => {
    assert.equal(humanDrinkingLeanMisses(undefined, arm(6)), 6);
    assert.equal(humanDrinkingLeanMisses(6, arm(4)), 4);
    assert.equal(humanDrinkingLeanMisses(4, arm(5)), 4);
  });

  test("ignores an arm that does not drink, however small its miss", () => {
    // 90° of shoulder flexion is past the drinking task's 67.5° bound.
    assert.equal(humanDrinkingLeanMisses(undefined, arm(0, 90)), undefined);
    assert.equal(humanDrinkingLeanMisses(6, arm(0, 90)), 6);
  });
});
