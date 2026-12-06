import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IClimbStairsCarryBoarding } from "./climb-stairs-carry-boarded/IClimbStairsCarryBoarding";
import { climbStairsCarryBoarded } from "./climbStairsCarryBoarded";

// An ankle 0.08 m above its sole: the floor reads 0.1 m with the 0.02 m margin.
function boarding(left: number, right: number): IClimbStairsCarryBoarding {
  return {
    entry: { feet: { left: { ankle: { x: -0.1, y: left, z: 0 } }, right: { ankle: { x: 0.1, y: right, z: 0 } } } },
    body: { measure: { ankleHeight: 0.08 } },
  };
}

test("boards a carry with both ankles above the floor's margin", () => {
  assert.equal(climbStairsCarryBoarded(boarding(0.25, 0.42)), true);
});

test("keeps a carry on the floor while either ankle is at or below the margin", () => {
  assert.equal(climbStairsCarryBoarded(boarding(0.08, 0.42)), false);
  assert.equal(climbStairsCarryBoarded(boarding(0.25, 0.09)), false);
  assert.equal(climbStairsCarryBoarded(boarding(0.08, 0.08)), false);
});
