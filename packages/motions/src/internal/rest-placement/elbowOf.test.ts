import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { elbowOf } from "./elbowOf";

test("carries the elbow to each resting place's own arm shape", () => {
  for (const [place, arm] of [
    ["pocket", "tucked"],
    ["hip", "akimbo"],
    ["claspedFront", "front"],
    ["claspedBehind", "behind"],
    ["behindHead", "raised"],
    ["chinRest", "forward"],
    ["elbowSupport", "folded"],
  ] as const)
    assert.equal(elbowOf(place), arm, place);
});
