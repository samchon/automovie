import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IWalkStrideFeet } from "./IWalkStrideFeet";
import { walkStrideAirborne } from "./walkStrideAirborne";

function feet(left: boolean, right: boolean): IWalkStrideFeet {
  return { feet: { left: { planted: left }, right: { planted: right } } };
}

test("names the foot in the air when only the other stands", () => {
  assert.equal(walkStrideAirborne(feet(true, false)), "right");
  assert.equal(walkStrideAirborne(feet(false, true)), "left");
});

test("names none when both feet stand or both are in the air", () => {
  assert.equal(walkStrideAirborne(feet(true, true)), undefined);
  assert.equal(walkStrideAirborne(feet(false, false)), undefined);
});
